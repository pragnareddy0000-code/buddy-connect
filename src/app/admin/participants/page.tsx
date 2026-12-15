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
      <div className="border-b border-[#3B82F6]/25 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.25em] text-[#FB923C]">
            Audited Roster
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#F8FAFF] mt-1">
            Participants &amp; Attendance
          </h1>
        </div>

        <a
          href={`/api/admin/participants/export?eventId=${encodeURIComponent(
            eventId
          )}&attendance=${encodeURIComponent(attendanceFilter)}`}
          className="min-h-[42px] px-5 py-2 rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-[#F8FAFF] border border-[#FB923C]/40 font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center shrink-0 transition-colors"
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
