import { notFound } from "next/navigation";
import Link from "next/link";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { getEventAdminById } from "@/db/queries/events";
import { formatISTDateTime, formatISTTime } from "@/lib/date";
import { and, eq, inArray } from "drizzle-orm";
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

  const eligibleCoordinators = await db
    .select()
    .from(profiles)
    .where(
      and(
        eq(profiles.isActive, true),
        inArray(profiles.role, ["FACULTY_COORDINATOR", "STUDENT_COORDINATOR"])
      )
    );

  const facultyOptions = eligibleCoordinators.filter(
    (p) => p.role === "FACULTY_COORDINATOR"
  );
  const studentOptions = eligibleCoordinators.filter(
    (p) => p.role === "STUDENT_COORDINATOR"
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          href="/admin/events"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-400 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Events
        </Link>

        <div className="flex gap-2">
          <Link
            href={`/admin/events/${ev.id}/edit`}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold inline-flex items-center"
          >
            Edit Event Details
          </Link>
          {ev.status !== "DRAFT" && (
            <Link
              href={`/events/${ev.slug}`}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sky-300 text-xs font-semibold inline-flex items-center"
            >
              View Public Page →
            </Link>
          )}
        </div>
      </div>

      {/* Header Summary */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-sky-400">
              Status: {ev.status}
            </span>
            <h1 className="font-serif text-3xl font-bold text-white mt-1">
              {ev.title}
            </h1>
          </div>
          <div className="text-right text-xs text-slate-300">
            <div>
              Confirmed: <strong>{ev.confirmedCount}</strong> / {ev.capacity}
            </div>
            <div className="text-sky-300">{ev.remainingSeats} seats remaining</div>
          </div>
        </div>

        <p className="text-sm text-slate-300">{ev.description}</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-300 pt-2">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-sky-400" />
            <span>{ev.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-sky-400" />
            <span>
              Reg window: {formatISTDateTime(ev.registrationOpen)} –{" "}
              {formatISTDateTime(ev.registrationClose)}
            </span>
          </div>
        </div>

        {/* Schedule slots */}
        <div className="pt-3 border-t border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Schedule Slots (IST)
            </span>
            <Link
              href="/admin/schedule"
              className="text-xs text-sky-400 hover:underline"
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
                  className="text-xs text-slate-300 flex justify-between bg-slate-950 p-2.5 rounded-lg border border-slate-800"
                >
                  <span>
                    {s.sessionLabel || "Main Session"} ({s.venue})
                  </span>
                  <span className="text-sky-300">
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
        eventId={ev.id}
        status={ev.status}
        facultyOptions={facultyOptions}
        studentOptions={studentOptions}
        currentCoordinators={ev.coordinators}
      />
    </div>
  );
}
