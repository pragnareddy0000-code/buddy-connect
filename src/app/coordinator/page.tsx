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
      <div className="border-b border-[#D4A72C]/25 pb-6">
        <span className="text-xs font-bold uppercase tracking-[0.25em] text-[#E5BE45]">
          {user.role.replace(/_/g, " ")}
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#FFF9EF] mt-1">
          My Assigned Events
        </h1>
      </div>

      {assigned.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[#1A1512] border border-[#D4A72C]/25 text-center space-y-2">
          <strong className="text-[#FFF9EF] block">No assigned activities yet</strong>
          <p className="text-xs text-[#FFF9EF]/65">
            Ask an administrator to assign you to an activity before checking in participants.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {assigned.map((item) => (
            <div
              key={item.event.id}
              className="p-6 rounded-2xl bg-[#1A1512] border border-[#D4A72C]/30 flex flex-col justify-between space-y-5"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded bg-[#D4A72C]/15 border border-[#D4A72C]/35 text-[11px] font-bold text-[#E5BE45]">
                    {item.slot}
                  </span>
                  <span className="text-[11px] text-[#FFF9EF]/60">{item.event.status}</span>
                </div>
                <h2 className="font-serif text-2xl font-bold text-[#FFF9EF]">
                  {item.event.title}
                </h2>
                <p className="text-xs text-[#FFF9EF]/80">{item.duty}</p>
                <div className="text-xs text-[#FFF9EF]/65 flex items-center gap-1.5 pt-1">
                  <MapPin className="w-3.5 h-3.5 text-[#E5BE45]" />
                  <span>{item.event.venue}</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-3 border-t border-[#D4A72C]/20">
                <Link
                  href={`/coordinator/events/${item.event.id}/check-in`}
                  className="flex-1 min-h-[44px] px-4 py-2 rounded-full bg-[#9E1B23] hover:bg-[#6E1018] text-[#FFF9EF] border border-[#E5BE45]/40 font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <QrCode className="w-4 h-4" /> QR Check-In
                </Link>
                <Link
                  href={`/coordinator/events/${item.event.id}`}
                  className="min-h-[44px] px-4 py-2 rounded-full bg-[#111111] border border-[#D4A72C]/30 hover:border-[#E5BE45] text-[#FFF9EF] font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition-colors"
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
