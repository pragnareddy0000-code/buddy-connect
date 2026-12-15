"use server";

import { db } from "@/db";
import {
  events,
  schedules,
  registrations,
  attendance,
} from "@/db/schema";
import { getAuthorizedActor } from "@/lib/auth/permissions";
import {
  generateOpaqueToken,
  hashQrToken,
  encryptQrToken,
  generateRegistrationCode,
} from "@/lib/crypto";
import { intervalsOverlap, formatISTDateTime } from "@/lib/date";
import { logAudit } from "@/lib/audit";
import { sendRegistrationConfirmationEmail } from "@/lib/mail";
import { and, eq, inArray } from "drizzle-orm";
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
  if (actor.user.role === "ADMIN") {
    return { error: "Administrators cannot register for events." };
  }

  // Collect selected activity IDs
  const rawIds = formData
    .getAll("eventIds")
    .map((v) => String(v).trim())
    .filter(Boolean);
  const selectedEventIds = Array.from(new Set(rawIds)).sort();

  if (selectedEventIds.length === 0) {
    return { error: "Select at least one activity to register." };
  }

  // Fetch schedules for selected events + student's existing confirmed registrations to check timing conflicts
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
        message: "Registration confirmed immediately and QR pass issued.",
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
      studentName: actor.user.name,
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
