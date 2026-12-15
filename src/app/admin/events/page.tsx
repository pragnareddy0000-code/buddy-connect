import Link from "next/link";
import { getAllEventsAdmin } from "@/db/queries/events";
import { formatISTDateTime } from "@/lib/date";
import { Plus, AlertTriangle, CheckCircle2, Users } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminEventsPage() {
  const events = await getAllEventsAdmin();

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#D4A72C]/25 pb-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.25em] text-[#E5BE45]">
            Program Management
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#FFF9EF] mt-1">
            Events &amp; Activities
          </h1>
        </div>

        <Link
          href="/admin/events/new"
          className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#9E1B23] hover:bg-[#6E1018] text-[#FFF9EF] border border-[#E5BE45]/40 font-bold text-xs uppercase tracking-wider inline-flex items-center gap-2 shrink-0 transition-colors"
        >
          <Plus className="w-4 h-4" /> New Activity
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {events.map((ev) => (
          <div
            key={ev.id}
            className="p-5 rounded-2xl bg-[#1A1512] border border-[#D4A72C]/30 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
          >
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider ${
                    ev.status === "PUBLISHED"
                      ? "bg-emerald-950/60 text-emerald-300 border border-emerald-500/35"
                      : ev.status === "COMPLETED"
                      ? "bg-purple-950/60 text-purple-300 border border-purple-500/35"
                      : "bg-amber-950/60 text-amber-300 border border-amber-500/35"
                  }`}
                >
                  {ev.status}
                </span>
                {ev.isCoordinatorStaffingComplete ? (
                  <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Staffing ready
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#E5BE45]">
                    <AlertTriangle className="w-3.5 h-3.5" /> Missing coordinators
                  </span>
                )}
              </div>

              <h2 className="font-serif text-2xl font-bold text-[#FFF9EF]">{ev.title}</h2>
              <div className="text-xs text-[#FFF9EF]/65 flex flex-wrap gap-4">
                <span>Venue: {ev.venue}</span>
                <span>
                  Confirmed: {ev.confirmedCount}
                </span>
                <span>Reg closes: {formatISTDateTime(ev.registrationClose)}</span>
              </div>

              <div className="flex flex-wrap gap-2 pt-1 text-[11px] text-[#FFF9EF]/80">
                <span className="inline-flex items-center gap-1 text-[#E5BE45]">
                  <Users className="w-3.5 h-3.5" />
                </span>
                {ev.coordinators.length === 0 ? (
                  <span className="text-[#FFF9EF]/45">No coordinators assigned</span>
                ) : (
                  ev.coordinators.map((c) => (
                    <span
                      key={c.id}
                      className="px-2 py-0.5 rounded bg-[#111111] border border-[#D4A72C]/25"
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
                className="min-h-[40px] px-4 py-2 rounded-full bg-[#9E1B23]/25 hover:bg-[#9E1B23]/45 border border-[#D4A72C]/40 text-[#E5BE45] text-xs font-bold inline-flex items-center transition-colors"
              >
                Manage &amp; Staffing
              </Link>
              <Link
                href={`/admin/events/${ev.id}/edit`}
                className="min-h-[40px] px-4 py-2 rounded-full bg-[#111111] border border-[#D4A72C]/25 hover:border-[#E5BE45] text-[#FFF9EF] text-xs font-semibold inline-flex items-center transition-colors"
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
