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
      <div className="border-b border-[#3B82F6]/25 pb-6">
        <span className="text-xs font-bold uppercase tracking-[0.25em] text-[#FB923C]">
          India Standard Time (IST)
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#F8FAFF] mt-1">
          Schedule &amp; Venue Conflicts
        </h1>
      </div>

      <ScheduleForm events={allEvents} />
      <ScheduleList slots={allSlots} />
    </div>
  );
}
