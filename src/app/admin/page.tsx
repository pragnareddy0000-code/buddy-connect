import Link from "next/link";
import { getAdminOverviewStats } from "@/db/queries/dashboard";
import { getAllEventsAdmin } from "@/db/queries/events";
import {
  Users,
  TicketCheck,
  Armchair,
  ScanLine,
  UserX,
  MapPin,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const [stats, allEvents] = await Promise.all([
    getAdminOverviewStats(),
    getAllEventsAdmin(),
  ]);

  const cards = [
    {
      label: "Distinct Students",
      value: stats.distinctStudents,
      icon: Users,
      accent: "text-white",
      href: "/admin/participants",
    },
    {
      label: "Confirmed Registrations",
      value: stats.confirmedRegistrations,
      icon: TicketCheck,
      accent: "text-sky-300",
      href: "/admin/participants",
    },
    {
      label: "Remaining Seats (Published)",
      value: stats.remainingSeats,
      icon: Armchair,
      accent: "text-emerald-400",
      href: "/admin/events",
    },
    {
      label: "Total Check-Ins",
      value: stats.totalCheckIns,
      icon: ScanLine,
      accent: "text-cyan-300",
      href: "/admin/participants?attendance=CHECKED_IN",
    },
    {
      label: "Missing Coordinators",
      value: stats.missingCoordinatorsCount,
      icon: UserX,
      accent: stats.missingCoordinatorsCount > 0 ? "text-amber-400" : "text-emerald-400",
      href: "/admin/events",
    },
    {
      label: "Unresolved Travel Origins",
      value: stats.unresolvedOrigins,
      icon: MapPin,
      accent: stats.unresolvedOrigins > 0 ? "text-amber-400" : "text-emerald-400",
      href: "/admin/random-picker",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-800 pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-sky-400">
            Buddy Connect 2026
          </span>
          <h1 className="font-serif text-3xl font-bold text-white mt-1">
            Admin Overview
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/events"
            className="min-h-[42px] px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs inline-flex items-center"
          >
            Manage Activities
          </Link>
          <Link
            href="/admin/random-picker"
            className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs inline-flex items-center"
          >
            Random Picker →
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link
              key={c.label}
              href={c.href}
              className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-sky-500/40 transition-colors space-y-2"
            >
              <div className="flex items-center justify-between text-xs text-slate-400 font-semibold uppercase tracking-wider">
                <span>{c.label}</span>
                <Icon className="w-4 h-4 text-sky-400" />
              </div>
              <div className={`font-serif text-3xl font-bold ${c.accent}`}>
                {c.value}
              </div>
            </Link>
          );
        })}
      </div>

      {/* Activity Seat & Staffing Snapshot */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl font-bold text-white">
            Activities Readiness &amp; Seats
          </h2>
          <Link href="/admin/events" className="text-xs font-semibold text-sky-400 hover:underline">
            View all →
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider">
                <th className="pb-3 pr-4">Activity</th>
                <th className="pb-3 pr-4">Status</th>
                <th className="pb-3 pr-4">Seats (Confirmed / Cap)</th>
                <th className="pb-3 pr-4">Staffing</th>
                <th className="pb-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {allEvents.map((ev) => (
                <tr key={ev.id}>
                  <td className="py-3 pr-4 font-semibold text-white">
                    {ev.title}
                  </td>
                  <td className="py-3 pr-4 text-slate-300">{ev.status}</td>
                  <td className="py-3 pr-4 text-sky-300">
                    {ev.confirmedCount} / {ev.capacity} ({ev.remainingSeats} left)
                  </td>
                  <td className="py-3 pr-4">
                    {ev.isCoordinatorStaffingComplete ? (
                      <span className="text-emerald-400">Ready</span>
                    ) : (
                      <span className="text-amber-400">Incomplete</span>
                    )}
                  </td>
                  <td className="py-3 text-right">
                    <Link
                      href={`/admin/events/${ev.id}`}
                      className="text-sky-400 font-semibold hover:underline"
                    >
                      Configure →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
