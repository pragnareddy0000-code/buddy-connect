import { db } from "@/db";
import { events, registrations, profiles, attendance } from "@/db/schema";
import { asc, desc, eq } from "drizzle-orm";
import { ParticipantsTable } from "./participants-table";

export const dynamic = "force-dynamic";

export default async function AdminParticipantsPage({
  searchParams,
}: {
  searchParams: Promise<{ eventId?: string; attendance?: string }>;
}) {
  const { eventId = "ALL", attendance: attendanceFilter = "ALL" } =
    await searchParams;

  const allEvents = await db
    .select({ id: events.id, title: events.title })
    .from(events)
    .orderBy(asc(events.sortOrder));

  const rows = await db
    .select({
      registrationId: registrations.id,
      registrationCode: registrations.registrationCode,
      status: registrations.status,
      confirmedAt: registrations.confirmedAt,
      eventId: events.id,
      eventTitle: events.title,
      profileId: profiles.id,
      name: profiles.name,
      email: profiles.email,
      institution: profiles.institution,
      department: profiles.department,
      year: profiles.year,
      checkedInAt: attendance.checkedInAt,
    })
    .from(registrations)
    .innerJoin(events, eq(registrations.eventId, events.id))
    .innerJoin(profiles, eq(registrations.participantId, profiles.id))
    .leftJoin(attendance, eq(attendance.registrationId, registrations.id))
    .orderBy(desc(registrations.confirmedAt));

  const filtered = rows.filter((r) => {
    if (eventId !== "ALL" && r.eventId !== eventId) return false;
    if (attendanceFilter === "CHECKED_IN") {
      return r.status === "CONFIRMED" && Boolean(r.checkedInAt);
    }
    if (attendanceFilter === "NOT_CHECKED_IN") {
      return r.status === "CONFIRMED" && !r.checkedInAt;
    }
    if (attendanceFilter === "CANCELLED") {
      return r.status === "CANCELLED";
    }
    return true;
  });

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-800 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-sky-400">
            Audited Roster
          </span>
          <h1 className="font-serif text-3xl font-bold text-white mt-1">
            Participants &amp; Attendance
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Filter by activity and attendance, correct student details, and export minimum-necessary roster fields (all exports are logged).
          </p>
        </div>

        <a
          href={`/api/admin/participants/export?eventId=${encodeURIComponent(
            eventId
          )}&attendance=${encodeURIComponent(attendanceFilter)}`}
          className="min-h-[42px] px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs inline-flex items-center justify-center shrink-0"
        >
          Export Filtered Roster (.xlsx)
        </a>
      </div>

      <ParticipantsTable
        events={allEvents}
        rows={filtered.map((r) => ({
          ...r,
          confirmedAt: r.confirmedAt.toISOString(),
          checkedInAt: r.checkedInAt ? r.checkedInAt.toISOString() : null,
        }))}
        selectedEventId={eventId}
        selectedAttendance={attendanceFilter}
      />
    </div>
  );
}
