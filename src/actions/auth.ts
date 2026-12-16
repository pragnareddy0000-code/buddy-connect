"use server";

import { auth } from "@/lib/auth/server";
import { getSession } from "@/lib/auth/session";
import { db } from "@/db";
import { profiles, travelOrigins, localities, programSettings, registrations, institutionFriends } from "@/db/schema";
import { studentProfileSchema, travelOriginSchema, arePhonesSame, canonicalizePhone } from "@/lib/validations/profile";
import { calculateHaversineKm, normalizeLocalityText, normalizePinCode } from "@/lib/geo";
import { eq, and, ne, or, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

export type ActionResult = {
  success?: boolean;
  error?: string;
  message?: string;
};

export async function logoutAction(): Promise<void> {
  try {
    await auth.signOut();
  } catch (err) {
    console.error("Sign out error:", err);
  }
  redirect("/auth/login");
}

export type PrepareSignupResult = {
  ok: boolean;
  error?: string;
  alreadyExists?: boolean;
};

type CleanupOutcome =
  | { status: "clear" }
  | { status: "protected"; message: string };

/** Deletes an abandoned unverified self-signup if it has no verified profile or registrations. */
async function cleanupUnverifiedParticipantRow(
  normalizedEmail: string
): Promise<CleanupOutcome> {
  const existingAuthRes = await db.execute(
    sql`SELECT id, "emailVerified" FROM neon_auth."user" WHERE lower(email) = ${normalizedEmail} LIMIT 1`
  );

  if (existingAuthRes.rows.length === 0) {
    return { status: "clear" };
  }

  const authRow = existingAuthRes.rows[0] as {
    id: string;
    emailVerified: boolean;
  };

  if (authRow.emailVerified) {
    return {
      status: "protected",
      message: "An account with this email already exists. Please sign in instead.",
    };
  }

  const [profile] = await db
    .select({ id: profiles.id, userId: profiles.userId, role: profiles.role })
    .from(profiles)
    .where(eq(profiles.email, normalizedEmail))
    .limit(1);

  if (profile) {
    if (profile.userId.startsWith("pending:") || profile.role !== "PARTICIPANT") {
      return {
        status: "protected",
        message: "An account with this email already exists. Please sign in to verify your email.",
      };
    }

    const [reg] = await db
      .select({ id: registrations.id })
      .from(registrations)
      .where(eq(registrations.participantId, profile.id))
      .limit(1);

    if (reg) {
      return {
        status: "protected",
        message: "An account with this email already exists. Please sign in to verify your email.",
      };
    }

    await db.delete(profiles).where(eq(profiles.id, profile.id));
  }

  await db.execute(
    sql`DELETE FROM neon_auth."user" WHERE id = ${authRow.id} AND "emailVerified" = false`
  );

  return { status: "clear" };
}

/**
 * Checks whether an email already belongs to a verified account before step-1 OTP signup,
 * and clears an abandoned unverified self-signup so the user can re-verify cleanly.
 */
export async function prepareEmailRegistrationAction(
  rawEmail: string
): Promise<PrepareSignupResult> {
  const normalizedEmail = rawEmail.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return { ok: false, error: "Please enter a valid email address." };
  }

  const outcome = await cleanupUnverifiedParticipantRow(normalizedEmail);
  if (outcome.status === "protected") {
    return { ok: false, alreadyExists: true, error: outcome.message };
  }

  return { ok: true };
}

/**
 * Removes an unverified self-signup record if the user goes back to change their email.
 */
export async function cleanupUnverifiedSignupAction(rawEmail: string): Promise<void> {
  const normalizedEmail = rawEmail.trim().toLowerCase();
  if (!normalizedEmail) return;
  await cleanupUnverifiedParticipantRow(normalizedEmail);
}

export async function updateProfileAction(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const session = await getSession();
  if (!session || !session.user.isActive) {
    return { error: "Please sign in to update your profile." };
  }

  const parsed = studentProfileSchema.safeParse({
    name: String(formData.get("name") ?? ""),
    institution: String(formData.get("institution") ?? ""),
    department: String(formData.get("department") ?? ""),
    year: String(formData.get("year") ?? ""),
    phone: String(formData.get("phone") ?? ""),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Invalid profile details." };
  }

  const [existingFriend] = await db
    .select({ phone: institutionFriends.phone })
    .from(institutionFriends)
    .where(eq(institutionFriends.participantId, session.user.id))
    .limit(1);

  if (existingFriend?.phone && arePhonesSame(parsed.data.phone, existingFriend.phone)) {
    return {
      error: "Your phone number cannot be the same as your friend's phone number.",
    };
  }

  const phoneCanonical = canonicalizePhone(parsed.data.phone);

  const [duplicateAccountPhone] = await db
    .select({ id: profiles.id })
    .from(profiles)
    .where(
      and(
        eq(profiles.phoneCanonical, phoneCanonical),
        ne(profiles.id, session.user.id)
      )
    )
    .limit(1);

  if (duplicateAccountPhone) {
    return {
      error: "This phone number is already used by another account.",
    };
  }

  try {
    await db
      .update(profiles)
      .set({
        name: parsed.data.name,
        institution: parsed.data.institution,
        department: parsed.data.department,
        year: parsed.data.year,
        phone: parsed.data.phone,
        phoneCanonical,
        updatedAt: new Date(),
      })
      .where(eq(profiles.id, session.user.id));
  } catch (err) {
    const pgErr = err as { code?: string; cause?: { code?: string } };
    if (pgErr?.code === "23505" || pgErr?.cause?.code === "23505") {
      return {
        error: "This phone number is already used by another account.",
      };
    }
    throw err;
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/profile");
  revalidatePath("/register");
  return { success: true, message: "Profile details saved." };
}

export async function saveTravelOriginAction(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const session = await getSession();
  if (!session || !session.user.isActive) {
    return { error: "Please sign in to save your travel origin." };
  }

  const optedIn = formData.get("optedIn") === "true" || formData.get("optedIn") === "on";
  const parsed = travelOriginSchema.safeParse({
    optedIn,
    town: formData.get("town") || "",
    state: formData.get("state") || "",
    pinCode: formData.get("pinCode") || "",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Invalid travel origin." };
  }

  if (!parsed.data.optedIn) {
    await db
      .insert(travelOrigins)
      .values({
        participantId: session.user.id,
        optedIn: false,
        town: null,
        state: null,
        pinCode: null,
        localityId: null,
        consentAt: null,
        reviewStatus: "DECLINED",
        calculatedDistanceKm: null,
      })
      .onConflictDoUpdate({
        target: travelOrigins.participantId,
        set: {
          optedIn: false,
          town: null,
          state: null,
          pinCode: null,
          localityId: null,
          consentAt: null,
          reviewStatus: "DECLINED",
          calculatedDistanceKm: null,
          updatedAt: new Date(),
        },
      });

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/profile");
    return { success: true, message: "You opted out of the distance draw." };
  }

  const town = parsed.data.town.trim();
  const state = parsed.data.state.trim();
  const pin = normalizePinCode(parsed.data.pinCode);

  if (!town && !pin) {
    return { error: "Enter at least your starting town or a 6-digit PIN code to enter the distance draw." };
  }

  const normalizedTown = town ? normalizeLocalityText(town) : "";
  const conditions = [];
  if (pin) conditions.push(eq(localities.pinCode, pin));
  if (normalizedTown && state) {
    conditions.push(
      and(eq(localities.normalizedName, normalizedTown), eq(localities.state, state))
    );
  } else if (normalizedTown) {
    conditions.push(eq(localities.normalizedName, normalizedTown));
  }

  const matchedLocalities =
    conditions.length > 0
      ? await db
          .select()
          .from(localities)
          .where(and(eq(localities.isReviewed, true), or(...conditions)))
      : [];

  const [settings] = await db
    .select()
    .from(programSettings)
    .where(eq(programSettings.id, "default"))
    .limit(1);

  let localityId: string | null = null;
  let reviewStatus: "UNRESOLVED" | "VERIFIED" | "AMBIGUOUS" = "UNRESOLVED";
  let calculatedDistanceKm: number | null = null;
  let reviewNote: string | null = null;

  if (matchedLocalities.length === 1) {
    const loc = matchedLocalities[0];
    localityId = loc.id;
    reviewStatus = "VERIFIED";
    if (
      settings?.campusLat != null &&
      settings?.campusLng != null
    ) {
      calculatedDistanceKm = calculateHaversineKm(
        settings.campusLat,
        settings.campusLng,
        loc.latitude,
        loc.longitude
      );
    }
  } else if (matchedLocalities.length > 1) {
    // Prefer exact PIN + name match if unique
    const exactPinAndName = matchedLocalities.filter(
      (l) => (!pin || l.pinCode === pin) && (!normalizedTown || l.normalizedName === normalizedTown)
    );
    if (exactPinAndName.length === 1) {
      const loc = exactPinAndName[0];
      localityId = loc.id;
      reviewStatus = "VERIFIED";
      if (settings?.campusLat != null && settings?.campusLng != null) {
        calculatedDistanceKm = calculateHaversineKm(
          settings.campusLat,
          settings.campusLng,
          loc.latitude,
          loc.longitude
        );
      }
    } else {
      reviewStatus = "AMBIGUOUS";
      reviewNote = "Multiple matching localities found; awaiting admin verification.";
    }
  } else {
    reviewStatus = "UNRESOLVED";
    reviewNote = "Locality not yet matched in reference table; awaiting admin review.";
  }

  await db
    .insert(travelOrigins)
    .values({
      participantId: session.user.id,
      optedIn: true,
      town: town || null,
      state: state || null,
      pinCode: pin,
      localityId,
      consentAt: new Date(),
      reviewStatus,
      reviewNote,
      calculatedDistanceKm,
      deleteAfter: settings?.originRetentionDeleteAt ?? null,
    })
    .onConflictDoUpdate({
      target: travelOrigins.participantId,
      set: {
        optedIn: true,
        town: town || null,
        state: state || null,
        pinCode: pin,
        localityId,
        consentAt: new Date(),
        reviewStatus,
        reviewNote,
        calculatedDistanceKm,
        deleteAfter: settings?.originRetentionDeleteAt ?? null,
        updatedAt: new Date(),
      },
    });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/profile");
  revalidatePath("/register");
  return {
    success: true,
    message:
      reviewStatus === "VERIFIED"
        ? "Travel origin verified against our locality table."
        : "Travel origin saved and queued for admin locality verification before the cutoff.",
  };
}
