import Link from "next/link";
import { requireCoordinator } from "@/lib/auth/permissions";
import { getCoordinatorAssignedEvents } from "@/db/queries/dashboard";
import { QrCode, Users, MapPin } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function CoordinatorHomePage() {
  const user = await requireCoordinator();
  const assigned = await getCoordinatorAssignedEvents(
    user.id,
    user.role === "ADMIN"
  );

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-800 pb-6">
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-sky-400">
          {user.role.replace(/_/g, " ")}
        </span>
        <h1 className="font-serif text-3xl font-bold text-white mt-1">
          My Assigned Events
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Check in registered students with QR passes or manual roster lookup, and manage content for your assigned activities.
        </p>
      </div>

      {assigned.length === 0 ? (
        <div className="p-10 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-2">
          <strong className="text-white block">No assigned activities yet</strong>
          <p className="text-xs text-slate-400">
            Ask an administrator to assign you to an activity before checking in participants.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {assigned.map((item) => (
            <div
              key={item.event.id}
              className="p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between space-y-5"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded bg-sky-500/15 border border-sky-500/30 text-[11px] font-bold text-sky-300">
                    {item.slot}
                  </span>
                  <span className="text-[11px] text-slate-400">{item.event.status}</span>
                </div>
                <h2 className="font-serif text-2xl font-bold text-white">
                  {item.event.title}
                </h2>
                <p className="text-xs text-slate-300">{item.duty}</p>
                <div className="text-xs text-slate-400 flex items-center gap-1.5 pt-1">
                  <MapPin className="w-3.5 h-3.5 text-sky-400" />
                  <span>{item.event.venue} • Capacity {item.event.capacity}</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-800">
                <Link
                  href={`/coordinator/events/${item.event.id}/check-in`}
                  className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-1.5"
                >
                  <QrCode className="w-4 h-4" /> QR Check-In
                </Link>
                <Link
                  href={`/coordinator/events/${item.event.id}`}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs inline-flex items-center justify-center gap-1.5"
                >
                  <Users className="w-4 h-4" /> Roster &amp; Tools
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
