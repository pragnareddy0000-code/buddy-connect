"use server";

import { db } from "@/db";
import {
  certificates,
  registrations,
  attendance,
  events,
  profiles,
  programSettings,
} from "@/db/schema";
import { getAuthorizedActor } from "@/lib/auth/permissions";
import { generateCertificateCode } from "@/lib/crypto";
import { logAudit } from "@/lib/audit";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export async function issueAttendanceCertificateAction(
  registrationId: string
): Promise<{ success?: boolean; error?: string; verificationCode?: string }> {
  const actor = await getAuthorizedActor();
  if (!actor) return { error: "Please sign in." };

  const [settings] = await db
    .select()
    .from(programSettings)
    .where(eq(programSettings.id, "default"))
    .limit(1);

  if (!settings?.certificatesEnabled) {
    return { error: "Attendance certificates are currently disabled by organizers." };
  }

  const outcome = await db.transaction(async (tx) => {
    const [row] = await tx
      .select({
        registration: registrations,
        participant: profiles,
        event: events,
        attendance: attendance,
      })
      .from(registrations)
      .innerJoin(profiles, eq(registrations.participantId, profiles.id))
      .innerJoin(events, eq(registrations.eventId, events.id))
      .leftJoin(attendance, eq(attendance.registrationId, registrations.id))
      .where(eq(registrations.id, registrationId))
      .limit(1);

    if (!row) return { error: "Registration not found." };

    const isOwner = row.registration.participantId === actor.user.id;
    const isAdmin = actor.user.role === "ADMIN";
    if (!isOwner && !isAdmin) {
      return { error: "Not authorized to issue this certificate." };
    }

    if (row.registration.status !== "CONFIRMED" || !row.attendance) {
      return {
        error: "Certificates are issued only after attendance check-in is recorded.",
      };
    }

    // Strict idempotency: one certificate per attended registration
    const [existing] = await tx
      .select()
      .from(certificates)
      .where(eq(certificates.registrationId, registrationId))
      .limit(1);

    if (existing) {
      return {
        success: true,
        verificationCode: existing.verificationCode,
      };
    }

    const verificationCode = generateCertificateCode();
    const [inserted] = await tx
      .insert(certificates)
      .values({
        registrationId: row.registration.id,
        eventId: row.event.id,
        participantId: row.participant.id,
        recipientName: row.participant.name,
        institution: row.participant.institution,
        verificationCode,
      })
      .returning();

    await logAudit(
      {
        actorId: actor.user.id,
        action: "CERTIFICATE_ISSUED",
        targetType: "certificate",
        targetId: inserted.id,
        metadata: { eventId: row.event.id, verificationCode },
      },
      tx
    );

    return {
      success: true,
      verificationCode: inserted.verificationCode,
    };
  });

  if (outcome.success) {
    revalidatePath("/dashboard/certificates");
    revalidatePath("/admin/certificates");
  }
  return outcome;
}

export async function issueAllAttendedCertificatesAction(): Promise<{
  success?: boolean;
  error?: string;
  count?: number;
}> {
  const actor = await getAuthorizedActor(["ADMIN"]);
  if (!actor) return { error: "Administrator privileges required." };

  const [settings] = await db
    .select()
    .from(programSettings)
    .where(eq(programSettings.id, "default"))
    .limit(1);

  if (!settings?.certificatesEnabled) {
    return { error: "Enable attendance certificates in Program Settings first." };
  }

  const attended = await db
    .select({
      registrationId: registrations.id,
      eventId: registrations.eventId,
      participantId: registrations.participantId,
      name: profiles.name,
      institution: profiles.institution,
    })
    .from(attendance)
    .innerJoin(registrations, eq(attendance.registrationId, registrations.id))
    .innerJoin(profiles, eq(registrations.participantId, profiles.id))
    .where(eq(registrations.status, "CONFIRMED"));

  let issuedCount = 0;
  for (const row of attended) {
    const [existing] = await db
      .select()
      .from(certificates)
      .where(eq(certificates.registrationId, row.registrationId))
      .limit(1);

    if (!existing) {
      await db.insert(certificates).values({
        registrationId: row.registrationId,
        eventId: row.eventId,
        participantId: row.participantId,
        recipientName: row.name,
        institution: row.institution,
        verificationCode: generateCertificateCode(),
      });
      issuedCount += 1;
    }
  }

  await logAudit({
    actorId: actor.user.id,
    action: "CERTIFICATES_BULK_ISSUED",
    targetType: "certificate",
    metadata: { issuedCount },
  });

  revalidatePath("/admin/certificates");
  revalidatePath("/dashboard/certificates");
  return { success: true, count: issuedCount };
}
