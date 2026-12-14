"use server";

import { auth } from "@/lib/auth/server";
import { getSession } from "@/lib/auth/session";
import { db } from "@/db";
import { profiles, travelOrigins, localities, programSettings } from "@/db/schema";
import { profileSchema, travelOriginSchema } from "@/lib/validations/profile";
import { calculateHaversineKm, normalizeLocalityText, normalizePinCode } from "@/lib/geo";
import { eq, and, or } from "drizzle-orm";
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

export async function updateProfileAction(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const session = await getSession();
  if (!session || !session.user.isActive) {
    return { error: "Please sign in to update your profile." };
  }

  const parsed = profileSchema.safeParse({
    name: formData.get("name"),
    institution: formData.get("institution"),
    department: formData.get("department"),
    year: formData.get("year"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Invalid profile details." };
  }

  await db
    .update(profiles)
    .set({
      name: parsed.data.name,
      institution: parsed.data.institution,
      department: parsed.data.department,
      year: parsed.data.year,
      updatedAt: new Date(),
    })
    .where(eq(profiles.id, session.user.id));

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
