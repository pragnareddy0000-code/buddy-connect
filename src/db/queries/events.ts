import { unstable_cache } from "next/cache";
import { db } from "../index";
import {
  events,
  schedules,
  eventCoordinators,
  profiles,
  registrations,
  programSettings,
} from "../schema";
import { PUBLIC_PROGRAM_TAG } from "@/lib/cache";
import { asc, desc, eq, inArray, and, sql } from "drizzle-orm";

export interface PublicCoordinatorInfo {
  slot: "FACULTY" | "STUDENT_1" | "STUDENT_2";
  name: string;
  department: string | null;
  duty: string;
}

export interface EventScheduleItem {
  id: string;
  eventId: string;
  venue: string;
  startTime: Date;
  endTime: Date;
  sessionLabel: string | null;
}

const getCachedProgramSettings = unstable_cache(
  async () => {
    const [settings] = await db
      .select()
      .from(programSettings)
      .where(eq(programSettings.id, "default"))
      .limit(1);
    return settings || null;
  },
  ["public-program-settings"],
  { revalidate: 60, tags: [PUBLIC_PROGRAM_TAG] }
);

export async function getProgramSettings() {
  const settings = await getCachedProgramSettings();
  if (!settings) return null;
  return {
    ...settings,
    originRetentionDeleteAt: settings.originRetentionDeleteAt
      ? new Date(settings.originRetentionDeleteAt)
      : null,
    updatedAt: new Date(settings.updatedAt),
  };
}

async function getConfirmedCountsMap(eventIds: string[]): Promise<Map<string, number>> {
  const map = new Map<string, number>();
  if (eventIds.length === 0) return map;

  const rows = await db
    .select({
      eventId: registrations.eventId,
      count: sql<number>`count(*)::int`,
    })
    .from(registrations)
    .where(
      and(
        inArray(registrations.eventId, eventIds),
        eq(registrations.status, "CONFIRMED")
      )
    )
    .groupBy(registrations.eventId);

  for (const r of rows) {
    map.set(r.eventId, r.count);
  }
  return map;
}

async function getPublicCoordinatorsMap(
  eventIds: string[]
): Promise<Map<string, PublicCoordinatorInfo[]>> {
  const map = new Map<string, PublicCoordinatorInfo[]>();
  if (eventIds.length === 0) return map;

  const rows = await db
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
    .orderBy(asc(eventCoordinators.slot));

  for (const r of rows) {
    const list = map.get(r.eventId) || [];
    list.push({
      slot: r.slot,
      name: r.name,
      department: r.department,
      duty: r.duty,
    });
    map.set(r.eventId, list);
  }
  return map;
}

async function getSchedulesMap(
  eventIds: string[]
): Promise<Map<string, EventScheduleItem[]>> {
  const map = new Map<string, EventScheduleItem[]>();
  if (eventIds.length === 0) return map;

  const rows = await db
    .select()
    .from(schedules)
    .where(inArray(schedules.eventId, eventIds))
    .orderBy(asc(schedules.startTime));

  for (const s of rows) {
    const list = map.get(s.eventId) || [];
    list.push({
      id: s.id,
      eventId: s.eventId,
      venue: s.venue,
      startTime: s.startTime,
      endTime: s.endTime,
      sessionLabel: s.sessionLabel,
    });
    map.set(s.eventId, list);
  }
  return map;
}

/**
 * Public-safe cached query for published/completed activities.
 * Never returns DRAFT events, private contact info, or remoteMeetingUrl.
 */
const getCachedPublishedEventsWithDetails = unstable_cache(
  async () => {
    const rows = await db
      .select({
        id: events.id,
        slug: events.slug,
        title: events.title,
        description: events.description,
        venue: events.venue,
        directions: events.directions,
        accessibilityInfo: events.accessibilityInfo,
        capacity: events.capacity,
        posterUrl: events.posterUrl,
        speakerInfo: events.speakerInfo,
        speakerApproved: events.speakerApproved,
        registrationOpen: events.registrationOpen,
        registrationClose: events.registrationClose,
        status: events.status,
        sortOrder: events.sortOrder,
      })
      .from(events)
      .where(inArray(events.status, ["PUBLISHED", "COMPLETED"]))
      .orderBy(asc(events.sortOrder), asc(events.createdAt));

    const ids = rows.map((r) => r.id);
    const [coordsMap, schedMap] = await Promise.all([
      getPublicCoordinatorsMap(ids),
      getSchedulesMap(ids),
    ]);

    return rows.map((ev) => ({
      ...ev,
      speakerInfo: ev.speakerApproved ? ev.speakerInfo : null,
      confirmedCount: 0,
      remainingSeats: ev.capacity,
      coordinators: coordsMap.get(ev.id) || [],
      schedules: schedMap.get(ev.id) || [],
    }));
  },
  ["public-published-events"],
  { revalidate: 60, tags: [PUBLIC_PROGRAM_TAG] }
);

export async function getPublishedEventsWithDetails() {
  const rows = await getCachedPublishedEventsWithDetails();
  return rows.map((ev) => ({
    ...ev,
    registrationOpen: new Date(ev.registrationOpen),
    registrationClose: new Date(ev.registrationClose),
    schedules: ev.schedules.map((s) => ({
      ...s,
      startTime: new Date(s.startTime),
      endTime: new Date(s.endTime),
    })),
  }));
}

const getCachedPublishedEventBySlug = unstable_cache(
  async (slug: string) => {
    const [ev] = await db
      .select({
        id: events.id,
        slug: events.slug,
        title: events.title,
        description: events.description,
        venue: events.venue,
        directions: events.directions,
        accessibilityInfo: events.accessibilityInfo,
        capacity: events.capacity,
        posterUrl: events.posterUrl,
        speakerInfo: events.speakerInfo,
        speakerApproved: events.speakerApproved,
        registrationOpen: events.registrationOpen,
        registrationClose: events.registrationClose,
        status: events.status,
        sortOrder: events.sortOrder,
      })
      .from(events)
      .where(and(eq(events.slug, slug), inArray(events.status, ["PUBLISHED", "COMPLETED"])))
      .limit(1);

    if (!ev) return null;

    const [coordsMap, schedMap] = await Promise.all([
      getPublicCoordinatorsMap([ev.id]),
      getSchedulesMap([ev.id]),
    ]);

    return {
      ...ev,
      speakerInfo: ev.speakerApproved ? ev.speakerInfo : null,
      confirmedCount: 0,
      remainingSeats: ev.capacity,
      coordinators: coordsMap.get(ev.id) || [],
      schedules: schedMap.get(ev.id) || [],
    };
  },
  ["public-published-event-by-slug"],
  { revalidate: 60, tags: [PUBLIC_PROGRAM_TAG] }
);

export async function getPublishedEventBySlug(slug: string) {
  const ev = await getCachedPublishedEventBySlug(slug);
  if (!ev) return null;
  return {
    ...ev,
    registrationOpen: new Date(ev.registrationOpen),
    registrationClose: new Date(ev.registrationClose),
    schedules: ev.schedules.map((s) => ({
      ...s,
      startTime: new Date(s.startTime),
      endTime: new Date(s.endTime),
    })),
  };
}

const getCachedPublicSchedule = unstable_cache(
  async () => {
    return await db
      .select({
        id: schedules.id,
        eventId: schedules.eventId,
        venue: schedules.venue,
        startTime: schedules.startTime,
        endTime: schedules.endTime,
        sessionLabel: schedules.sessionLabel,
        eventTitle: events.title,
        eventSlug: events.slug,
        eventStatus: events.status,
        accessibilityInfo: events.accessibilityInfo,
      })
      .from(schedules)
      .innerJoin(events, eq(schedules.eventId, events.id))
      .where(inArray(events.status, ["PUBLISHED", "COMPLETED"]))
      .orderBy(asc(schedules.startTime));
  },
  ["public-schedule"],
  { revalidate: 60, tags: [PUBLIC_PROGRAM_TAG] }
);

export async function getPublicSchedule() {
  const rows = await getCachedPublicSchedule();
  return rows.map((row) => ({
    ...row,
    startTime: new Date(row.startTime),
    endTime: new Date(row.endTime),
  }));
}

export async function getAllEventsAdmin() {
  const rows = await db
    .select()
    .from(events)
    .orderBy(asc(events.sortOrder), desc(events.createdAt));

  const ids = rows.map((r) => r.id);
  const [countsMap, schedMap] = await Promise.all([
    getConfirmedCountsMap(ids),
    getSchedulesMap(ids),
  ]);

  const coordRows =
    ids.length > 0
      ? await db
          .select({
            id: eventCoordinators.id,
            eventId: eventCoordinators.eventId,
            userId: eventCoordinators.userId,
            slot: eventCoordinators.slot,
            duty: eventCoordinators.duty,
            name: profiles.name,
            email: profiles.email,
            role: profiles.role,
            isActive: profiles.isActive,
          })
          .from(eventCoordinators)
          .innerJoin(profiles, eq(eventCoordinators.userId, profiles.id))
          .where(inArray(eventCoordinators.eventId, ids))
          .orderBy(asc(eventCoordinators.slot))
      : [];

  const coordsMap = new Map<string, typeof coordRows>();
  for (const c of coordRows) {
    const list = coordsMap.get(c.eventId) || [];
    list.push(c);
    coordsMap.set(c.eventId, list);
  }

  return rows.map((ev) => {
    const confirmedCount = countsMap.get(ev.id) || 0;
    const coordinators = coordsMap.get(ev.id) || [];
    const hasFaculty = coordinators.some(
      (c) => c.slot === "FACULTY" && c.role === "FACULTY_COORDINATOR" && c.isActive
    );
    const hasStudent = coordinators.some(
      (c) =>
        (c.slot === "STUDENT_1" || c.slot === "STUDENT_2") &&
        c.role === "STUDENT_COORDINATOR" &&
        c.isActive
    );

    return {
      ...ev,
      confirmedCount,
      remainingSeats: Math.max(0, ev.capacity - confirmedCount),
      coordinators,
      schedules: schedMap.get(ev.id) || [],
      isCoordinatorStaffingComplete: hasFaculty && hasStudent,
    };
  });
}

export async function getEventAdminById(id: string) {
  const [ev] = await db.select().from(events).where(eq(events.id, id)).limit(1);
  if (!ev) return null;

  const [countsMap, schedMap, coordRows] = await Promise.all([
    getConfirmedCountsMap([ev.id]),
    getSchedulesMap([ev.id]),
    db
      .select({
        id: eventCoordinators.id,
        eventId: eventCoordinators.eventId,
        userId: eventCoordinators.userId,
        slot: eventCoordinators.slot,
        duty: eventCoordinators.duty,
        name: profiles.name,
        email: profiles.email,
        role: profiles.role,
        isActive: profiles.isActive,
      })
      .from(eventCoordinators)
      .innerJoin(profiles, eq(eventCoordinators.userId, profiles.id))
      .where(eq(eventCoordinators.eventId, ev.id))
      .orderBy(asc(eventCoordinators.slot)),
  ]);

  const confirmedCount = countsMap.get(ev.id) || 0;

  return {
    ...ev,
    confirmedCount,
    remainingSeats: Math.max(0, ev.capacity - confirmedCount),
    coordinators: coordRows,
    schedules: schedMap.get(ev.id) || [],
  };
}
