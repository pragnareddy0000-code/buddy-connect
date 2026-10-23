"use server";

import { db } from "@/db";
import {
  certificates,
  events,
  profiles,
  registrations,
  registrationMembers,
  results,
} from "@/db/schema";
import { eq, and, or } from "drizzle-orm";
import { requireAuth, requireManager } from "@/lib/auth/permissions";
import { generateCertificatePdfBuffer } from "@/lib/certificates/generator";
import { uploadCertificatePdf } from "@/lib/storage/certificates";
import { revalidatePath } from "next/cache";

export async function generateParticipantCertificateAction(
  eventId: string,
  participantId?: string
) {
  const user = await requireAuth();
  const targetParticipantId = participantId || user.id;

  // Fetch event
  const [event] = await db
    .select()
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);

  if (!event) {
    return { error: "Event not found." };
  }

  // Fetch target participant (solo participant or team captain/leader profile)
  const [participant] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, targetParticipantId))
    .limit(1);

  if (!participant) {
    return { error: "Participant not found." };
  }

  // Verify participant registration
  const [registration] = await db
    .select()
    .from(registrations)
    .where(
      and(
        eq(registrations.eventId, eventId),
        eq(registrations.participantId, targetParticipantId)
      )
    )
    .limit(1);

  if (!registration) {
    return { error: "Registration not found." };
  }

  // Check results for winner status (by registrationId or participantId)
  const [winnerResult] = await db
    .select()
    .from(results)
    .where(
      and(
        eq(results.eventId, eventId),
        or(
          eq(results.registrationId, registration.id),
          eq(results.participantId, targetParticipantId)
        )
      )
    )
    .limit(1);

  let certificateType: "PARTICIPATION" | "MERIT" | "WINNER" = "PARTICIPATION";
  let positionText = "";

  if (winnerResult) {
    certificateType = "WINNER";
    positionText =
      winnerResult.position === 1
        ? "1st Place (Winner)"
        : winnerResult.position === 2
        ? "2nd Place (Runner-up)"
        : winnerResult.position === 3
        ? "3rd Place (2nd Runner-up)"
        : `Rank ${winnerResult.position}`;
  }

  // Fetch all existing certificates for this registration to ensure strict idempotency
  const existingCerts = await db
    .select()
    .from(certificates)
    .where(
      and(
        eq(certificates.eventId, eventId),
        eq(certificates.registrationId, registration.id)
      )
    );

  const createdCertificates = [];

  // 1. Leader / Solo Participant Certificate (registrationMemberId is null)
  const leaderCert = existingCerts.find(
    (c) =>
      c.registrationMemberId === null ||
      (!c.registrationMemberId && c.participantId === targetParticipantId)
  );

  if (!leaderCert) {
    const certRand = Math.random().toString(36).substring(2, 8).toUpperCase();
    const certificateId = `AAROH26-${event.category.substring(0, 3)}-${certRand}`;

    const pdfBuffer = await generateCertificatePdfBuffer({
      certificateId,
      recipientName: participant.name,
      rollNumber: participant.rollNumber,
      eventName: event.name,
      certificateType,
      category: event.category,
      eventDate: new Date(event.eventDate).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
      positionText,
    });

    const storagePath = await uploadCertificatePdf(certificateId, pdfBuffer);

    const [newCert] = await db
      .insert(certificates)
      .values({
        eventId: event.id,
        participantId: targetParticipantId,
        registrationId: registration.id,
        registrationMemberId: null,
        recipientName: participant.name,
        recipientRollNumber: participant.rollNumber || null,
        certificateType,
        certificateId,
        storagePath,
      })
      .returning();

    createdCertificates.push(newCert);
  } else {
    createdCertificates.push(leaderCert);
  }

  // 2. If TEAM registration, process each member in registration_members
  if (registration.registrationType === "TEAM") {
    const members = await db
      .select()
      .from(registrationMembers)
      .where(eq(registrationMembers.registrationId, registration.id));

    for (const member of members) {
      const memberCert = existingCerts.find(
        (c) => c.registrationMemberId === member.id
      );

      if (!memberCert) {
        const certRand = Math.random().toString(36).substring(2, 8).toUpperCase();
        const certificateId = `AAROH26-${event.category.substring(0, 3)}-${certRand}`;

        const pdfBuffer = await generateCertificatePdfBuffer({
          certificateId,
          recipientName: member.name,
          rollNumber: member.rollNumber,
          eventName: event.name,
          certificateType,
          category: event.category,
          eventDate: new Date(event.eventDate).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
          }),
          positionText,
        });

        const storagePath = await uploadCertificatePdf(certificateId, pdfBuffer);

        const [newMemberCert] = await db
          .insert(certificates)
          .values({
            eventId: event.id,
            participantId: targetParticipantId, // Owned by leader so leader can view & download
            registrationId: registration.id,
            registrationMemberId: member.id,
            recipientName: member.name,
            recipientRollNumber: member.rollNumber || null,
            certificateType,
            certificateId,
            storagePath,
          })
          .returning();

        createdCertificates.push(newMemberCert);
      } else {
        createdCertificates.push(memberCert);
      }
    }
  }

  revalidatePath("/dashboard/certificates");
  revalidatePath(`/dashboard/registrations/${registration.id}`);
  return {
    success: true,
    certificate: createdCertificates[0],
    certificates: createdCertificates,
  };
}

export async function generateAllEventCertificatesAction(eventId: string) {
  await requireManager();

  const [event] = await db
    .select()
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);

  if (!event) {
    return { error: "Event not found" };
  }

  // Find all approved registrations
  const approvedRegs = await db
    .select()
    .from(registrations)
    .where(
      and(
        eq(registrations.eventId, eventId),
        eq(registrations.status, "APPROVED")
      )
    );

  let generatedCount = 0;
  for (const reg of approvedRegs) {
    try {
      const res = await generateParticipantCertificateAction(
        eventId,
        reg.participantId
      );
      if (res.success && res.certificates) {
        generatedCount += res.certificates.length;
      }
    } catch (err) {
      console.error(`Failed to generate certs for reg ${reg.id}`, err);
    }
  }

  revalidatePath("/dashboard/certificates");
  revalidatePath(`/manager/events/${eventId}`);
  revalidatePath(`/admin/events/${eventId}`);
  return { success: true, count: generatedCount };
}
