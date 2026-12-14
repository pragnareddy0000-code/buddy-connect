import { db } from "@/db";
import { events, schedules } from "@/db/schema";
import { asc, eq } from "drizzle-orm";
import { ScheduleForm } from "./schedule-form";
import { ScheduleList } from "./schedule-list";

export const dynamic = "force-dynamic";

export default async function AdminSchedulePage() {
  const allEvents = await db
    .select({ id: events.id, title: events.title, venue: events.venue })
    .from(events)
    .orderBy(asc(events.sortOrder));

  const allSlots = await db
    .select({
      id: schedules.id,
      eventId: schedules.eventId,
      venue: schedules.venue,
      startTime: schedules.startTime,
      endTime: schedules.endTime,
      sessionLabel: schedules.sessionLabel,
      eventTitle: events.title,
      eventStatus: events.status,
    })
    .from(schedules)
    .innerJoin(events, eq(schedules.eventId, events.id))
    .orderBy(asc(schedules.startTime));

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-800 pb-6">
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-sky-400">
          India Standard Time (IST)
        </span>
        <h1 className="font-serif text-3xl font-bold text-white mt-1">
          Schedule &amp; Venue Conflicts
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          All timestamps are stored and displayed in IST. Overlapping venue slots are flagged automatically.
        </p>
      </div>

      <ScheduleForm events={allEvents} />
      <ScheduleList slots={allSlots} />
    </div>
  );
}
