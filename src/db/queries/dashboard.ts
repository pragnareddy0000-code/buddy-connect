import { db } from "../index";
import {
  profiles,
  registrations,
  events,
  eventCoordinators,
  attendance,
  travelOrigins,
  institutionFriends,
} from "../schema";
import { and, desc, eq, inArray, ne, sql } from "drizzle-orm";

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

export interface RegisteredUserFriend {
  id: string;
  friendName: string;
  department: string;
  year: string;
  rollOrEmail: string | null;
  phone: string | null;
  createdAt: string;
}

export interface RegisteredUserActivity {
  registrationId: string;
  eventTitle: string;
  registrationCode: string;
  status: "CONFIRMED" | "CANCELLED";
}

export interface RegisteredUserRecord {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  institution: string | null;
  department: string | null;
  year: string | null;
  role: string;
  isActive: boolean;
  createdAt: string;
  profileCompleted: boolean;
  friend: RegisteredUserFriend | null;
  activities: RegisteredUserActivity[];
}

export async function getAdminRegisteredUsers(): Promise<RegisteredUserRecord[]> {
  const userRows = await db
    .select()
    .from(profiles)
    .where(ne(profiles.role, "ADMIN"))
    .orderBy(desc(profiles.createdAt));

  if (userRows.length === 0) return [];

  const userIds = userRows.map((u) => u.id);

  const [friendRows, regRows] = await Promise.all([
    db
      .select()
      .from(institutionFriends)
      .where(inArray(institutionFriends.participantId, userIds)),
    db
      .select({
        participantId: registrations.participantId,
        registrationId: registrations.id,
        registrationCode: registrations.registrationCode,
        status: registrations.status,
        eventTitle: events.title,
      })
      .from(registrations)
      .innerJoin(events, eq(registrations.eventId, events.id))
      .where(inArray(registrations.participantId, userIds))
      .orderBy(desc(registrations.confirmedAt)),
  ]);

  const friendMap = new Map<string, RegisteredUserFriend>();
  for (const f of friendRows) {
    if (!friendMap.has(f.participantId)) {
      friendMap.set(f.participantId, {
        id: f.id,
        friendName: f.friendName,
        department: f.department,
        year: f.year,
        rollOrEmail: f.rollOrEmail,
        phone: f.phone,
        createdAt: f.createdAt.toISOString(),
      });
    }
  }

  const activityMap = new Map<string, RegisteredUserActivity[]>();
  for (const r of regRows) {
    const list = activityMap.get(r.participantId) || [];
    list.push({
      registrationId: r.registrationId,
      eventTitle: r.eventTitle,
      registrationCode: r.registrationCode,
      status: r.status,
    });
    activityMap.set(r.participantId, list);
  }

  return userRows
    .filter(
      (u) =>
        u.role === "PARTICIPANT" ||
        friendMap.has(u.id) ||
        activityMap.has(u.id)
    )
    .map((u) => {
      const profileCompleted = Boolean(
        u.institution?.trim() &&
          u.department?.trim() &&
          u.year?.trim() &&
          u.phone?.trim()
      );
      return {
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone,
        institution: u.institution,
        department: u.department,
        year: u.year,
        role: u.role,
        isActive: u.isActive,
        createdAt: u.createdAt.toISOString(),
        profileCompleted,
        friend: friendMap.get(u.id) || null,
        activities: activityMap.get(u.id) || [],
      };
    });
}
