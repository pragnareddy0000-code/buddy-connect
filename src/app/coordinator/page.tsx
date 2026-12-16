import Link from "next/link";
import { requireCoordinator } from "@/lib/auth/permissions";
import { getCoordinatorAssignedEvents } from "@/db/queries/dashboard";
import { formatCoordinatorSlotLabel } from "@/lib/coordinator-labels";
import { QrCode, Users, MapPin, Download } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function CoordinatorHomePage() {
  const user = await requireCoordinator();
  const assigned = await getCoordinatorAssignedEvents(
    user.id,
    user.role === "ADMIN"
  );

  return (
    <div className="space-y-8">
      <div className="border-b border-[#3B82F6]/25 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.25em] text-[#FB923C]">
            {user.role.replace(/_/g, " ")}
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#F8FAFF] mt-1">
            My Assigned Events
          </h1>
        </div>

        <a
          href="/api/coordinator/participants/export"
          className="min-h-[40px] px-4 py-2 rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-[#F8FAFF] border border-[#FB923C]/40 font-bold text-xs uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors self-start sm:self-auto"
        >
          <Download className="w-3.5 h-3.5" />
          Participants (.xlsx)
        </a>
      </div>

      {assigned.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[#132242] border border-[#3B82F6]/25 text-center space-y-2">
          <strong className="text-[#F8FAFF] block">No assigned activities yet</strong>
          <p className="text-xs text-[#F8FAFF]/65">
            Ask an administrator to assign you to an activity before checking in participants.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {assigned.map((item) => (
            <div
              key={item.event.id}
              className="p-6 rounded-2xl bg-[#132242] border border-[#3B82F6]/30 flex flex-col justify-between space-y-5"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded bg-[#2563EB]/20 border border-[#3B82F6]/40 text-[11px] font-bold text-[#93C5FD]">
                    {formatCoordinatorSlotLabel(item.slot)}
                  </span>
                  <span className="text-[11px] text-[#F8FAFF]/60">{item.event.status}</span>
                </div>
                <h2 className="font-serif text-2xl font-bold text-[#F8FAFF]">
                  {item.event.title}
                </h2>
                <p className="text-xs text-[#F8FAFF]/80">{item.duty}</p>
                <div className="text-xs text-[#F8FAFF]/65 flex items-center gap-1.5 pt-1">
                  <MapPin className="w-3.5 h-3.5 text-[#FB923C]" />
                  <span>{item.event.venue}</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-3 border-t border-[#3B82F6]/20">
                <Link
                  href={`/coordinator/events/${item.event.id}/check-in`}
                  className="flex-1 min-h-[44px] px-4 py-2 rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-[#F8FAFF] border border-[#FB923C]/40 font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <QrCode className="w-4 h-4" /> QR Check-In
                </Link>
                <Link
                  href={`/coordinator/events/${item.event.id}`}
                  className="min-h-[44px] px-4 py-2 rounded-full bg-[#0B162C] border border-[#3B82F6]/30 hover:border-[#FB923C] text-[#F8FAFF] font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition-colors"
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
