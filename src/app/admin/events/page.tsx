import Link from "next/link";
import { getAllEventsAdmin } from "@/db/queries/events";
import { formatISTDateTime } from "@/lib/date";
import { Plus, AlertTriangle, CheckCircle2, Users } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminEventsPage() {
  const events = await getAllEventsAdmin();

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-sky-400">
            Program Management
          </span>
          <h1 className="font-serif text-3xl font-bold text-white mt-1">
            Events &amp; Activities
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Drafts stay hidden from students until 1 Faculty + 1–2 Student Coordinators and an IST schedule are assigned.
          </p>
        </div>

        <Link
          href="/admin/events/new"
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs uppercase tracking-wider inline-flex items-center gap-2 shrink-0"
        >
          <Plus className="w-4 h-4" /> New Activity
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {events.map((ev) => (
          <div
            key={ev.id}
            className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
          >
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider ${
                    ev.status === "PUBLISHED"
                      ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                      : ev.status === "COMPLETED"
                      ? "bg-purple-500/15 text-purple-300 border border-purple-500/30"
                      : "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                  }`}
                >
                  {ev.status}
                </span>
                {ev.isCoordinatorStaffingComplete ? (
                  <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Staffing ready
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] text-amber-400">
                    <AlertTriangle className="w-3.5 h-3.5" /> Missing coordinators
                  </span>
                )}
              </div>

              <h2 className="font-serif text-xl font-bold text-white">{ev.title}</h2>
              <div className="text-xs text-slate-400 flex flex-wrap gap-4">
                <span>Venue: {ev.venue}</span>
                <span>
                  Seats: {ev.confirmedCount} / {ev.capacity} ({ev.remainingSeats} left)
                </span>
                <span>Reg closes: {formatISTDateTime(ev.registrationClose)}</span>
              </div>

              <div className="flex flex-wrap gap-2 pt-1 text-[11px] text-slate-300">
                <span className="inline-flex items-center gap-1 text-slate-400">
                  <Users className="w-3.5 h-3.5" />
                </span>
                {ev.coordinators.length === 0 ? (
                  <span className="text-slate-500">No coordinators assigned</span>
                ) : (
                  ev.coordinators.map((c) => (
                    <span
                      key={c.id}
                      className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800"
                    >
                      {c.slot}: {c.name}
                    </span>
                  ))
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 shrink-0">
              <Link
                href={`/admin/events/${ev.id}`}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 text-xs font-bold inline-flex items-center"
              >
                Manage &amp; Staffing
              </Link>
              <Link
                href={`/admin/events/${ev.id}/edit`}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold inline-flex items-center"
              >
                Edit
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
