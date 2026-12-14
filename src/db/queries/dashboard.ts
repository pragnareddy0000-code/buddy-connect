import { db } from "../index";
import {
  profiles,
  registrations,
  events,
  eventCoordinators,
  attendance,
  travelOrigins,
} from "../schema";
import { and, desc, eq, inArray, sql } from "drizzle-orm";

export async function getAdminOverviewStats() {
  const [distinctStudents] = await db
    .select({
      count: sql<number>`count(distinct ${registrations.participantId})::int`,
    })
    .from(registrations)
    .where(eq(registrations.status, "CONFIRMED"));

  const [confirmedRegs] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(registrations)
    .where(eq(registrations.status, "CONFIRMED"));

  const [totalCheckIns] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(attendance);

  const [unresolvedOrigins] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(travelOrigins)
    .where(
      and(
        eq(travelOrigins.optedIn, true),
        inArray(travelOrigins.reviewStatus, ["UNRESOLVED", "AMBIGUOUS"])
      )
    );

  const allEvents = await db.select().from(events);
  const publishedEvents = allEvents.filter((e) => e.status === "PUBLISHED");

  const regCounts =
    publishedEvents.length > 0
      ? await db
          .select({
            eventId: registrations.eventId,
            count: sql<number>`count(*)::int`,
          })
          .from(registrations)
          .where(
            and(
              inArray(
                registrations.eventId,
                publishedEvents.map((e) => e.id)
              ),
              eq(registrations.status, "CONFIRMED")
            )
          )
          .groupBy(registrations.eventId)
      : [];

  const countMap = new Map(regCounts.map((r) => [r.eventId, r.count]));
  const remainingSeats = publishedEvents.reduce(
    (sum, ev) => sum + Math.max(0, ev.capacity - (countMap.get(ev.id) || 0)),
    0
  );

  // Check events missing required coordinator assignments
  const coordRows = await db
    .select({
      eventId: eventCoordinators.eventId,
      slot: eventCoordinators.slot,
      isActive: profiles.isActive,
      role: profiles.role,
    })
    .from(eventCoordinators)
    .innerJoin(profiles, eq(eventCoordinators.userId, profiles.id));

  const coordsByEvent = new Map<string, typeof coordRows>();
  for (const c of coordRows) {
    const list = coordsByEvent.get(c.eventId) || [];
    list.push(c);
    coordsByEvent.set(c.eventId, list);
  }

  let missingCoordinatorsCount = 0;
  for (const ev of allEvents) {
    const list = coordsByEvent.get(ev.id) || [];
    const hasFaculty = list.some(
      (c) => c.slot === "FACULTY" && c.role === "FACULTY_COORDINATOR" && c.isActive
    );
    const hasStudent = list.some(
      (c) =>
        (c.slot === "STUDENT_1" || c.slot === "STUDENT_2") &&
        c.role === "STUDENT_COORDINATOR" &&
        c.isActive
    );
    if (!hasFaculty || !hasStudent) {
      missingCoordinatorsCount += 1;
    }
  }

  return {
    distinctStudents: distinctStudents?.count || 0,
    confirmedRegistrations: confirmedRegs?.count || 0,
    remainingSeats,
    totalCheckIns: totalCheckIns?.count || 0,
    missingCoordinatorsCount,
    unresolvedOrigins: unresolvedOrigins?.count || 0,
    totalEvents: allEvents.length,
    publishedEvents: publishedEvents.length,
  };
}

export async function getCoordinatorAssignedEvents(userId: string, isAdmin: boolean) {
  if (isAdmin) {
    const rows = await db.select().from(events);
    return rows.map((ev) => ({
      event: ev,
      slot: "ADMIN" as const,
      duty: "Program Administrator",
    }));
  }

  const rows = await db
    .select({
      event: events,
      slot: eventCoordinators.slot,
      duty: eventCoordinators.duty,
    })
    .from(eventCoordinators)
    .innerJoin(events, eq(eventCoordinators.eventId, events.id))
    .where(eq(eventCoordinators.userId, userId));

  return rows;
}

export async function getEventRoster(eventId: string) {
  const rows = await db
    .select({
      registrationId: registrations.id,
      registrationCode: registrations.registrationCode,
      status: registrations.status,
      confirmedAt: registrations.confirmedAt,
      participantId: profiles.id,
      name: profiles.name,
      institution: profiles.institution,
      department: profiles.department,
      year: profiles.year,
      checkedInAt: attendance.checkedInAt,
    })
    .from(registrations)
    .innerJoin(profiles, eq(registrations.participantId, profiles.id))
    .leftJoin(attendance, eq(attendance.registrationId, registrations.id))
    .where(eq(registrations.eventId, eventId))
    .orderBy(desc(registrations.confirmedAt));

  return rows;
}
