import Link from "next/link";
import { getAdminOverviewStats } from "@/db/queries/dashboard";
import { getAllEventsAdmin } from "@/db/queries/events";
import {
  Users,
  TicketCheck,
  ScanLine,
  UserX,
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
      accent: "text-[#F8FAFF]",
      href: "/admin/participants",
    },
    {
      label: "Confirmed Registrations",
      value: stats.confirmedRegistrations,
      icon: TicketCheck,
      accent: "text-[#FB923C]",
      href: "/admin/participants",
    },
    {
      label: "Total Check-Ins",
      value: stats.totalCheckIns,
      icon: ScanLine,
      accent: "text-emerald-400",
      href: "/admin/participants?attendance=CHECKED_IN",
    },
    {
      label: "Missing Coordinators",
      value: stats.missingCoordinatorsCount,
      icon: UserX,
      accent: stats.missingCoordinatorsCount > 0 ? "text-amber-400" : "text-emerald-400",
      href: "/admin/events",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="border-b border-[#3B82F6]/25 pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.25em] text-[#FB923C]">
            Buddy Connect 2026
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#F8FAFF] mt-1">
            Admin Overview
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/events"
            className="min-h-[42px] px-5 py-2 rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-[#F8FAFF] border border-[#FB923C]/40 font-bold text-xs uppercase tracking-wider inline-flex items-center transition-colors"
          >
            Manage Activities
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
              className="p-5 rounded-2xl bg-[#132242] border border-[#3B82F6]/25 border-l-2 border-l-[#3B82F6] hover:border-[#FB923C] transition-colors space-y-2"
            >
              <div className="flex items-center justify-between text-xs text-[#FB923C] font-semibold uppercase tracking-wider">
                <span>{c.label}</span>
                <Icon className="w-4 h-4 text-[#FB923C]" />
              </div>
              <div className={`font-serif text-4xl font-bold ${c.accent}`}>
                {c.value}
              </div>
            </Link>
          );
        })}
      </div>

      {/* Activity Readiness & Registrations Snapshot */}
      <div className="p-6 rounded-2xl bg-[#132242] border border-[#3B82F6]/30 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl font-bold text-[#F8FAFF]">
            Activities Readiness &amp; Registrations
          </h2>
          <Link href="/admin/events" className="text-xs font-semibold text-[#FB923C] hover:underline">
            View all →
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#3B82F6]/25 text-[#FB923C] uppercase tracking-wider">
                <th className="pb-3 pr-4">Activity</th>
                <th className="pb-3 pr-4">Status</th>
                <th className="pb-3 pr-4">Confirmed</th>
                <th className="pb-3 pr-4">Staffing</th>
                <th className="pb-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#3B82F6]/15">
              {allEvents.map((ev) => (
                <tr key={ev.id}>
                  <td className="py-3 pr-4 font-semibold text-[#F8FAFF]">
                    {ev.title}
                  </td>
                  <td className="py-3 pr-4 text-[#F8FAFF]/80">{ev.status}</td>
                  <td className="py-3 pr-4 text-[#FB923C]">
                    {ev.confirmedCount} confirmed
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
                      className="text-[#FB923C] font-semibold hover:underline"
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
