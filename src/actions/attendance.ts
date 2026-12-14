"use server";

import { db } from "@/db";
import { registrations, attendance, profiles, events } from "@/db/schema";
import { authorizeEventCoordinator } from "@/lib/auth/permissions";
import { hashQrToken } from "@/lib/crypto";
import { logAudit } from "@/lib/audit";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export interface CheckInResult {
  success?: boolean;
  error?: string;
  alreadyCheckedIn?: boolean;
  checkedInAt?: string;
  participantName?: string;
  registrationCode?: string;
  institution?: string | null;
}

export async function checkInByTokenAction(
  eventId: string,
  rawTokenOrCode: string
): Promise<CheckInResult> {
  const authz = await authorizeEventCoordinator(eventId);
  if (!authz) {
    return { error: "You are not assigned as a coordinator for this activity." };
  }

  const input = rawTokenOrCode.trim();
  if (!input) {
    return { error: "Scan a QR pass or enter a registration code." };
  }

  const tokenHash = hashQrToken(input);
  const upperCode = input.toUpperCase();

  const result = await db.transaction(async (tx): Promise<CheckInResult> => {
    // 1. Try matching by opaque QR token hash across all events to detect wrong-event passes cleanly
    let [regRow] = await tx
      .select({
        registration: registrations,
        participant: profiles,
        eventTitle: events.title,
      })
      .from(registrations)
      .innerJoin(profiles, eq(registrations.participantId, profiles.id))
      .innerJoin(events, eq(registrations.eventId, events.id))
      .where(eq(registrations.qrTokenHash, tokenHash))
      .limit(1);

    // 2. Fallback to manual registrationCode lookup within this event
    if (!regRow) {
      [regRow] = await tx
        .select({
          registration: registrations,
          participant: profiles,
          eventTitle: events.title,
        })
        .from(registrations)
        .innerJoin(profiles, eq(registrations.participantId, profiles.id))
        .innerJoin(events, eq(registrations.eventId, events.id))
        .where(eq(registrations.registrationCode, upperCode))
        .limit(1);
    }

    if (!regRow) {
      return { error: "Invalid or cancelled pass — no matching active registration found." };
    }

    if (regRow.registration.eventId !== eventId) {
      return {
        error: `Wrong-event pass: this pass is for "${regRow.eventTitle}", not this activity.`,
      };
    }

    if (regRow.registration.status !== "CONFIRMED") {
      return { error: "This registration was cancelled and its pass is invalid." };
    }

    // Check existing attendance (repeated scans return the first check-in!)
    const [existingAttendance] = await tx
      .select()
      .from(attendance)
      .where(eq(attendance.registrationId, regRow.registration.id))
      .limit(1);

    if (existingAttendance) {
      return {
        success: true,
        alreadyCheckedIn: true,
        checkedInAt: existingAttendance.checkedInAt.toISOString(),
        participantName: regRow.participant.name,
        registrationCode: regRow.registration.registrationCode,
        institution: regRow.participant.institution,
      };
    }

    const [created] = await tx
      .insert(attendance)
      .values({
        registrationId: regRow.registration.id,
        checkedInByUserId: authz.user.id,
      })
      .returning();

    await logAudit(
      {
        actorId: authz.user.id,
        action: "PARTICIPANT_CHECKED_IN",
        targetType: "registration",
        targetId: regRow.registration.id,
        metadata: {
          eventId,
          registrationCode: regRow.registration.registrationCode,
          method: regRow.registration.qrTokenHash === tokenHash ? "QR" : "CODE",
        },
      },
      tx
    );

    return {
      success: true,
      alreadyCheckedIn: false,
      checkedInAt: created.checkedInAt.toISOString(),
      participantName: regRow.participant.name,
      registrationCode: regRow.registration.registrationCode,
      institution: regRow.participant.institution,
    };
  });

  if (result.success) {
    revalidatePath(`/coordinator/events/${eventId}`);
    revalidatePath(`/coordinator/events/${eventId}/check-in`);
    revalidatePath("/admin");
    revalidatePath("/admin/participants");
    revalidatePath("/dashboard");
  }

  return result;
}

export async function checkInByRegistrationIdAction(
  eventId: string,
  registrationId: string
): Promise<CheckInResult> {
  const authz = await authorizeEventCoordinator(eventId);
  if (!authz) {
    return { error: "You are not assigned as a coordinator for this activity." };
  }

  const result = await db.transaction(async (tx): Promise<CheckInResult> => {
    const [regRow] = await tx
      .select({
        registration: registrations,
        participant: profiles,
      })
      .from(registrations)
      .innerJoin(profiles, eq(registrations.participantId, profiles.id))
      .where(
        and(
          eq(registrations.id, registrationId),
          eq(registrations.eventId, eventId)
        )
      )
      .limit(1);

    if (!regRow) {
      return { error: "Registration not found for this activity." };
    }
    if (regRow.registration.status !== "CONFIRMED") {
      return { error: "Cancelled registrations cannot be checked in." };
    }

    const [existing] = await tx
      .select()
      .from(attendance)
      .where(eq(attendance.registrationId, regRow.registration.id))
      .limit(1);

    if (existing) {
      return {
        success: true,
        alreadyCheckedIn: true,
        checkedInAt: existing.checkedInAt.toISOString(),
        participantName: regRow.participant.name,
        registrationCode: regRow.registration.registrationCode,
        institution: regRow.participant.institution,
      };
    }

    const [created] = await tx
      .insert(attendance)
      .values({
        registrationId: regRow.registration.id,
        checkedInByUserId: authz.user.id,
      })
      .returning();

    await logAudit(
      {
        actorId: authz.user.id,
        action: "PARTICIPANT_CHECKED_IN",
        targetType: "registration",
        targetId: regRow.registration.id,
        metadata: { eventId, method: "ROSTER_BUTTON" },
      },
      tx
    );

    return {
      success: true,
      alreadyCheckedIn: false,
      checkedInAt: created.checkedInAt.toISOString(),
      participantName: regRow.participant.name,
      registrationCode: regRow.registration.registrationCode,
      institution: regRow.participant.institution,
    };
  });

  if (result.success) {
    revalidatePath(`/coordinator/events/${eventId}`);
    revalidatePath(`/coordinator/events/${eventId}/check-in`);
    revalidatePath("/admin");
    revalidatePath("/admin/participants");
    revalidatePath("/dashboard");
  }

  return result;
}
