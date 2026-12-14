"use server";

import { db } from "@/db";
import {
  events,
  schedules,
  registrations,
  profiles,
  attendance,
  travelOrigins,
  localities,
  programSettings,
} from "@/db/schema";
import { getAuthorizedActor } from "@/lib/auth/permissions";
import { profileSchema, travelOriginSchema } from "@/lib/validations/profile";
import {
  generateOpaqueToken,
  hashQrToken,
  encryptQrToken,
  generateRegistrationCode,
} from "@/lib/crypto";
import { calculateHaversineKm, normalizeLocalityText, normalizePinCode } from "@/lib/geo";
import { intervalsOverlap, formatISTDateTime } from "@/lib/date";
import { logAudit } from "@/lib/audit";
import { sendRegistrationConfirmationEmail } from "@/lib/mail";
import { and, eq, inArray, or, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export type ActivityOutcomeStatus =
  | "confirmed"
  | "already_registered"
  | "full"
  | "closed"
  | "conflict";

export interface ActivityRegistrationOutcome {
  eventId: string;
  eventTitle: string;
  status: ActivityOutcomeStatus;
  message: string;
  registrationCode?: string;
  registrationId?: string;
}

export interface MultiRegistrationActionState {
  submitted?: boolean;
  error?: string;
  emailSent?: boolean;
  results?: ActivityRegistrationOutcome[];
}

export async function submitMultiRegistrationAction(
  _prevState: MultiRegistrationActionState | null,
  formData: FormData
): Promise<MultiRegistrationActionState> {
  const actor = await getAuthorizedActor();
  if (!actor) {
    return { error: "Please sign in to register for activities." };
  }
  if (!actor.emailVerified) {
    return { error: "Please verify your email address before registering." };
  }

  // 1. Validate & save participant profile details
  const profileParsed = profileSchema.safeParse({
    name: formData.get("name"),
    institution: formData.get("institution"),
    department: formData.get("department"),
    year: formData.get("year"),
  });

  if (!profileParsed.success) {
    return { error: profileParsed.error.issues[0]?.message || "Complete your profile details." };
  }

  // 2. Validate optional travel origin if opted in
  const optedIn = formData.get("originOptIn") === "true" || formData.get("originOptIn") === "on";
  const originParsed = travelOriginSchema.safeParse({
    optedIn,
    town: formData.get("originTown") || "",
    state: formData.get("originState") || "",
    pinCode: formData.get("originPinCode") || "",
  });

  if (!originParsed.success) {
    return { error: originParsed.error.issues[0]?.message || "Check your travel origin input." };
  }

  if (optedIn && !originParsed.data.town.trim() && !normalizePinCode(originParsed.data.pinCode)) {
    return {
      error: "Enter your starting town or a 6-digit PIN code if opting into the distance draw, or uncheck the draw option to skip.",
    };
  }

  // 3. Collect selected activity IDs
  const rawIds = formData
    .getAll("eventIds")
    .map((v) => String(v).trim())
    .filter(Boolean);
  const selectedEventIds = Array.from(new Set(rawIds)).sort();

  if (selectedEventIds.length === 0) {
    return { error: "Select at least one activity to register." };
  }

  // Update profile details
  await db
    .update(profiles)
    .set({
      name: profileParsed.data.name,
      institution: profileParsed.data.institution,
      department: profileParsed.data.department,
      year: profileParsed.data.year,
      updatedAt: new Date(),
    })
    .where(eq(profiles.id, actor.user.id));

  // Save travel origin if student opted in (skipping leaves existing or none untouched unless explicitly opted out)
  if (optedIn) {
    const town = originParsed.data.town.trim();
    const state = originParsed.data.state.trim();
    const pin = normalizePinCode(originParsed.data.pinCode);
    const normalizedTown = town ? normalizeLocalityText(town) : "";

    const conditions = [];
    if (pin) conditions.push(eq(localities.pinCode, pin));
    if (normalizedTown && state) {
      conditions.push(and(eq(localities.normalizedName, normalizedTown), eq(localities.state, state)));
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

    if (matchedLocalities.length === 1) {
      const loc = matchedLocalities[0];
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
    } else if (matchedLocalities.length > 1) {
      const exact = matchedLocalities.filter(
        (l) => (!pin || l.pinCode === pin) && (!normalizedTown || l.normalizedName === normalizedTown)
      );
      if (exact.length === 1) {
        localityId = exact[0].id;
        reviewStatus = "VERIFIED";
        if (settings?.campusLat != null && settings?.campusLng != null) {
          calculatedDistanceKm = calculateHaversineKm(
            settings.campusLat,
            settings.campusLng,
            exact[0].latitude,
            exact[0].longitude
          );
        }
      } else {
        reviewStatus = "AMBIGUOUS";
      }
    }

    await db
      .insert(travelOrigins)
      .values({
        participantId: actor.user.id,
        optedIn: true,
        town: town || null,
        state: state || null,
        pinCode: pin,
        localityId,
        consentAt: new Date(),
        reviewStatus,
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
          calculatedDistanceKm,
          deleteAfter: settings?.originRetentionDeleteAt ?? null,
          updatedAt: new Date(),
        },
      });
  }

  // 4. Fetch schedules for selected events + student's existing confirmed registrations to check timing conflicts
  const existingConfirmed = await db
    .select({ eventId: registrations.eventId })
    .from(registrations)
    .where(
      and(
        eq(registrations.participantId, actor.user.id),
        eq(registrations.status, "CONFIRMED")
      )
    );

  const existingEventIds = new Set(existingConfirmed.map((r) => r.eventId));
  const checkScheduleIds = Array.from(
    new Set([...selectedEventIds, ...Array.from(existingEventIds)])
  );

  const schedRows =
    checkScheduleIds.length > 0
      ? await db
          .select({
            eventId: schedules.eventId,
            startTime: schedules.startTime,
            endTime: schedules.endTime,
            eventTitle: events.title,
          })
          .from(schedules)
          .innerJoin(events, eq(schedules.eventId, events.id))
          .where(inArray(schedules.eventId, checkScheduleIds))
      : [];

  for (let i = 0; i < schedRows.length; i++) {
    for (let j = i + 1; j < schedRows.length; j++) {
      const a = schedRows[i];
      const b = schedRows[j];
      if (a.eventId === b.eventId) continue;
      // Only flag if at least one of the pair is newly requested (not already confirmed)
      const involvesSelected =
        selectedEventIds.includes(a.eventId) || selectedEventIds.includes(b.eventId);
      if (
        involvesSelected &&
        intervalsOverlap(a.startTime, a.endTime, b.startTime, b.endTime)
      ) {
        return {
          error: `Timing conflict between "${a.eventTitle}" and "${b.eventTitle}". Please adjust your selection so activities do not overlap.`,
        };
      }
    }
  }

  // 5. Process each requested activity inside its own row-locked DB transaction
  // so partial success is supported and each choice receives an individual outcome.
  const outcomes: ActivityRegistrationOutcome[] = [];
  const newlyConfirmedForMail: Array<{
    eventTitle: string;
    registrationCode: string;
    venue: string;
    scheduleText: string;
  }> = [];

  for (const eventId of selectedEventIds) {
    const outcome = await db.transaction(async (tx): Promise<ActivityRegistrationOutcome> => {
      const [ev] = await tx
        .select()
        .from(events)
        .where(eq(events.id, eventId))
        .for("update");

      if (!ev) {
        return {
          eventId,
          eventTitle: "Unknown activity",
          status: "closed",
          message: "Activity was not found.",
        };
      }

      const now = new Date();
      const windowOpen =
        ev.status === "PUBLISHED" &&
        now >= ev.registrationOpen &&
        now <= ev.registrationClose;

      // Check existing registration first: repeated requests return existing confirmed pass!
      const [existingReg] = await tx
        .select()
        .from(registrations)
        .where(
          and(
            eq(registrations.eventId, ev.id),
            eq(registrations.participantId, actor.user.id)
          )
        )
        .limit(1);

      if (existingReg && existingReg.status === "CONFIRMED") {
        return {
          eventId: ev.id,
          eventTitle: ev.title,
          status: "already_registered",
          message: "Already registered — your existing QR pass remains active.",
          registrationCode: existingReg.registrationCode,
          registrationId: existingReg.id,
        };
      }

      if (!windowOpen) {
        return {
          eventId: ev.id,
          eventTitle: ev.title,
          status: "closed",
          message:
            ev.status !== "PUBLISHED"
              ? "This activity is not open for registration."
              : now < ev.registrationOpen
              ? `Registration opens on ${formatISTDateTime(ev.registrationOpen)}.`
              : `Registration closed on ${formatISTDateTime(ev.registrationClose)}.`,
        };
      }

      // Count active confirmed seats under the locked event row
      const [countRow] = await tx
        .select({ count: sql<number>`count(*)::int` })
        .from(registrations)
        .where(
          and(
            eq(registrations.eventId, ev.id),
            eq(registrations.status, "CONFIRMED")
          )
        );

      const confirmedCount = countRow?.count || 0;
      if (confirmedCount >= ev.capacity) {
        return {
          eventId: ev.id,
          eventTitle: ev.title,
          status: "full",
          message: "All seats are currently taken. No new pass was issued.",
        };
      }

      const opaqueToken = generateOpaqueToken(24);
      const tokenHash = hashQrToken(opaqueToken);
      const tokenCiphertext = encryptQrToken(opaqueToken);

      let registrationId = "";
      let registrationCode = "";

      if (existingReg && existingReg.status === "CANCELLED") {
        const [reactivated] = await tx
          .update(registrations)
          .set({
            status: "CONFIRMED",
            qrTokenHash: tokenHash,
            qrTokenCiphertext: tokenCiphertext,
            confirmedAt: now,
            cancelledAt: null,
            updatedAt: now,
          })
          .where(eq(registrations.id, existingReg.id))
          .returning();

        registrationId = reactivated.id;
        registrationCode = reactivated.registrationCode;
      } else {
        registrationCode = generateRegistrationCode();
        const [inserted] = await tx
          .insert(registrations)
          .values({
            eventId: ev.id,
            participantId: actor.user.id,
            registrationCode,
            status: "CONFIRMED",
            qrTokenHash: tokenHash,
            qrTokenCiphertext: tokenCiphertext,
            confirmedAt: now,
          })
          .returning();

        registrationId = inserted.id;
      }

      await logAudit(
        {
          actorId: actor.user.id,
          action: "REGISTRATION_CONFIRMED",
          targetType: "registration",
          targetId: registrationId,
          metadata: { eventId: ev.id, registrationCode },
        },
        tx
      );

      const evSlot = schedRows.find((s) => s.eventId === ev.id);
      newlyConfirmedForMail.push({
        eventTitle: ev.title,
        registrationCode,
        venue: ev.venue,
        scheduleText: evSlot ? formatISTDateTime(evSlot.startTime) : "See My Buddy Connect",
      });

      return {
        eventId: ev.id,
        eventTitle: ev.title,
        status: "confirmed",
        message: "Seat confirmed immediately and QR pass issued.",
        registrationCode,
        registrationId,
      };
    });

    outcomes.push(outcome);
  }

  let emailSent = false;
  if (newlyConfirmedForMail.length > 0) {
    const mailRes = await sendRegistrationConfirmationEmail({
      to: actor.user.email,
      studentName: profileParsed.data.name,
      confirmedItems: newlyConfirmedForMail,
    });
    emailSent = mailRes.sent;
  }

  revalidatePath("/dashboard");
  revalidatePath("/events");
  revalidatePath("/register");
  revalidatePath("/admin");
  revalidatePath("/admin/events");
  revalidatePath("/admin/participants");

  return {
    submitted: true,
    emailSent,
    results: outcomes,
  };
}

export async function cancelRegistrationAction(
  registrationId: string
): Promise<{ success?: boolean; error?: string }> {
  const actor = await getAuthorizedActor();
  if (!actor) return { error: "Please sign in." };

  const outcome = await db.transaction(async (tx) => {
    const [reg] = await tx
      .select()
      .from(registrations)
      .where(
        and(
          eq(registrations.id, registrationId),
          eq(registrations.participantId, actor.user.id)
        )
      )
      .for("update");

    if (!reg) return { error: "Registration not found." };
    if (reg.status === "CANCELLED") {
      return { success: true };
    }

    const [checkedIn] = await tx
      .select()
      .from(attendance)
      .where(eq(attendance.registrationId, reg.id))
      .limit(1);

    if (checkedIn) {
      return { error: "Cannot cancel after check-in attendance has been recorded." };
    }

    await tx
      .update(registrations)
      .set({
        status: "CANCELLED",
        cancelledAt: new Date(),
        qrTokenHash: null,
        qrTokenCiphertext: null,
        updatedAt: new Date(),
      })
      .where(eq(registrations.id, reg.id));

    await logAudit(
      {
        actorId: actor.user.id,
        action: "REGISTRATION_CANCELLED",
        targetType: "registration",
        targetId: reg.id,
        metadata: { eventId: reg.eventId },
      },
      tx
    );

    return { success: true };
  });

  if (outcome.success) {
    revalidatePath("/dashboard");
    revalidatePath("/events");
    revalidatePath("/register");
    revalidatePath("/admin");
    revalidatePath("/admin/events");
    revalidatePath("/admin/participants");
  }
  return outcome;
}
