import { db } from "../index";
import {
  registrations,
  events,
  schedules,
  eventCoordinators,
  profiles,
  attendance,
  travelOrigins,
  localities,
  certificates,
} from "../schema";
import { decryptQrToken } from "@/lib/crypto";
import { asc, desc, eq, inArray, and, sql } from "drizzle-orm";

export async function getMyBuddyConnectData(participantId: string) {
  const regRows = await db
    .select({
      registration: registrations,
      event: events,
      attendance: attendance,
      certificate: certificates,
    })
    .from(registrations)
    .innerJoin(events, eq(registrations.eventId, events.id))
    .leftJoin(attendance, eq(attendance.registrationId, registrations.id))
    .leftJoin(certificates, eq(certificates.registrationId, registrations.id))
    .where(eq(registrations.participantId, participantId))
    .orderBy(desc(registrations.confirmedAt));

  const eventIds = Array.from(new Set(regRows.map((r) => r.event.id)));

  const schedRows =
    eventIds.length > 0
      ? await db
          .select()
          .from(schedules)
          .where(inArray(schedules.eventId, eventIds))
          .orderBy(asc(schedules.startTime))
      : [];

  const coordRows =
    eventIds.length > 0
      ? await db
          .select({
            eventId: eventCoordinators.eventId,
            slot: eventCoordinators.slot,
            duty: eventCoordinators.duty,
            name: profiles.name,
            department: profiles.department,
          })
          .from(eventCoordinators)
          .innerJoin(profiles, eq(eventCoordinators.userId, profiles.id))
          .where(inArray(eventCoordinators.eventId, eventIds))
          .orderBy(asc(eventCoordinators.slot))
      : [];

  const schedMap = new Map<string, typeof schedRows>();
  for (const s of schedRows) {
    const list = schedMap.get(s.eventId) || [];
    list.push(s);
    schedMap.set(s.eventId, list);
  }

  const coordMap = new Map<string, typeof coordRows>();
  for (const c of coordRows) {
    const list = coordMap.get(c.eventId) || [];
    list.push(c);
    coordMap.set(c.eventId, list);
  }

  const [originRow] = await db
    .select({
      origin: travelOrigins,
      locality: localities,
    })
    .from(travelOrigins)
    .leftJoin(localities, eq(travelOrigins.localityId, localities.id))
    .where(eq(travelOrigins.participantId, participantId))
    .limit(1);

  const items = regRows.map((r) => {
    const isConfirmed = r.registration.status === "CONFIRMED";
    const qrToken =
      isConfirmed && r.registration.qrTokenCiphertext
        ? decryptQrToken(r.registration.qrTokenCiphertext)
        : null;

    return {
      id: r.registration.id,
      registrationCode: r.registration.registrationCode,
      status: r.registration.status,
      confirmedAt: r.registration.confirmedAt,
      cancelledAt: r.registration.cancelledAt,
      qrToken,
      checkedInAt: r.attendance?.checkedInAt ?? null,
      certificateCode: r.certificate?.verificationCode ?? null,
      event: {
        id: r.event.id,
        slug: r.event.slug,
        title: r.event.title,
        venue: r.event.venue,
        directions: r.event.directions,
        accessibilityInfo: r.event.accessibilityInfo,
        remoteMeetingUrl: isConfirmed ? r.event.remoteMeetingUrl : null,
      },
      schedules: schedMap.get(r.event.id) || [],
      coordinators: coordMap.get(r.event.id) || [],
    };
  });

  return {
    registrations: items,
    travelOrigin: originRow
      ? {
          ...originRow.origin,
          localityName: originRow.locality?.name ?? null,
          localityState: originRow.locality?.state ?? null,
        }
      : null,
  };
}

export async function getParticipantDashboardStats(participantId: string) {
  const [confirmed] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(registrations)
    .where(
      and(
        eq(registrations.participantId, participantId),
        eq(registrations.status, "CONFIRMED")
      )
    );

  const [attended] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(attendance)
    .innerJoin(registrations, eq(attendance.registrationId, registrations.id))
    .where(eq(registrations.participantId, participantId));

  const [certs] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(certificates)
    .where(eq(certificates.participantId, participantId));

  return {
    confirmedCount: confirmed?.count || 0,
    attendedCount: attended?.count || 0,
    certificatesCount: certs?.count || 0,
  };
}
