import { notFound } from "next/navigation";
import Link from "next/link";
import { db } from "@/db";
import { eventCoordinators, profiles } from "@/db/schema";
import { getEventAdminById } from "@/db/queries/events";
import { formatISTDateTime, formatISTTime } from "@/lib/date";
import { and, asc, eq, inArray, ne } from "drizzle-orm";
import { EventAdminControls } from "./event-controls";
import { ArrowLeft, MapPin, Clock } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminEventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ev = await getEventAdminById(id);
  if (!ev) notFound();

  const [eligibleCoordinators, assignedElsewhere] = await Promise.all([
    db
      .select()
      .from(profiles)
      .where(
        and(
          eq(profiles.isActive, true),
          inArray(profiles.role, ["FACULTY_COORDINATOR", "STUDENT_COORDINATOR"])
        )
      )
      .orderBy(asc(profiles.name)),
    db
      .select({ userId: eventCoordinators.userId })
      .from(eventCoordinators)
      .where(ne(eventCoordinators.eventId, ev.id)),
  ]);

  const assignedElsewhereIds = new Set(assignedElsewhere.map((a) => a.userId));
  const availableCoordinators = eligibleCoordinators.filter(
    (p) => !assignedElsewhereIds.has(p.id)
  );

  const facultyOptions = availableCoordinators.filter(
    (p) => p.role === "FACULTY_COORDINATOR"
  );
  const studentOptions = availableCoordinators.filter(
    (p) => p.role === "STUDENT_COORDINATOR"
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          href="/admin/events"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E5BE45] uppercase tracking-wider hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Events
        </Link>

        <div className="flex gap-2">
          <Link
            href={`/admin/events/${ev.id}/edit`}
            className="min-h-[40px] px-4 py-2 rounded-full bg-[#1A1512] border border-[#D4A72C]/30 hover:border-[#E5BE45] text-[#FFF9EF] text-xs font-semibold inline-flex items-center transition-colors"
          >
            Edit Event Details
          </Link>
          {ev.status !== "DRAFT" && (
            <Link
              href={`/events/${ev.slug}`}
              className="min-h-[40px] px-4 py-2 rounded-full bg-[#111111] border border-[#D4A72C]/35 text-[#E5BE45] text-xs font-semibold inline-flex items-center hover:border-[#E5BE45]"
            >
              View Public Page →
            </Link>
          )}
        </div>
      </div>

      {/* Header Summary */}
      <div className="p-6 rounded-2xl bg-[#1A1512] border border-[#D4A72C]/30 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#E5BE45]">
              Status: {ev.status}
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#FFF9EF] mt-1">
              {ev.title}
            </h1>
          </div>
          <div className="text-right text-xs text-[#FFF9EF]/80">
            <div>
              Confirmed: <strong className="text-[#E5BE45]">{ev.confirmedCount}</strong>
            </div>
          </div>
        </div>

        <p className="text-sm text-[#FFF9EF]/80">{ev.description}</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#FFF9EF]/80 pt-2">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#E5BE45]" />
            <span>{ev.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#E5BE45]" />
            <span>
              Reg window: {formatISTDateTime(ev.registrationOpen)} –{" "}
              {formatISTDateTime(ev.registrationClose)}
            </span>
          </div>
        </div>

        {/* Schedule slots */}
        <div className="pt-3 border-t border-[#D4A72C]/20 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#E5BE45]">
              Schedule Slots (IST)
            </span>
            <Link
              href="/admin/schedule"
              className="text-xs text-[#E5BE45] hover:underline"
            >
              Manage schedule →
            </Link>
          </div>
          {ev.schedules.length === 0 ? (
            <p className="text-xs text-amber-400">
              No schedule slots added yet. Add at least one slot before publishing.
            </p>
          ) : (
            <div className="space-y-1.5">
              {ev.schedules.map((s) => (
                <div
                  key={s.id}
                  className="text-xs text-[#FFF9EF]/80 flex justify-between bg-[#111111] p-2.5 rounded-lg border border-[#D4A72C]/20"
                >
                  <span>
                    {s.sessionLabel || "Main Session"} ({s.venue})
                  </span>
                  <span className="text-[#E5BE45]">
                    {formatISTDateTime(s.startTime)} – {formatISTTime(s.endTime)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Publication & Atomic Coordinator Staffing Controls */}
      <EventAdminControls
        key={`${ev.id}:${ev.coordinators.map((c) => `${c.slot}:${c.userId}`).join(",")}`}
        eventId={ev.id}
        status={ev.status}
        facultyOptions={facultyOptions}
        studentOptions={studentOptions}
        currentCoordinators={ev.coordinators}
      />
    </div>
  );
}
