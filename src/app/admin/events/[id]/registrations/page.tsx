import Link from "next/link";
import { notFound } from "next/navigation";
import { getEventAdminById } from "@/db/queries/events";
import { getEventRoster } from "@/db/queries/dashboard";
import { formatISTTime } from "@/lib/date";
import { ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminEventRegistrationsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [ev, roster] = await Promise.all([
    getEventAdminById(id),
    getEventRoster(id),
  ]);
  if (!ev) notFound();

  return (
    <div className="space-y-6">
      <Link
        href={`/admin/events/${ev.id}`}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E5BE45] uppercase tracking-wider hover:underline"
      >
        <ArrowLeft className="w-4 h-4" /> Back to {ev.title}
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#D4A72C]/25 pb-5">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#FFF9EF]">
            {ev.title} — Roster
          </h1>
          <p className="text-xs text-[#FFF9EF]/65 mt-1">
            {ev.confirmedCount} confirmed
          </p>
        </div>

        <a
          href={`/api/admin/events/${ev.id}/export`}
          className="min-h-[40px] px-5 py-2 rounded-full bg-[#9E1B23] hover:bg-[#6E1018] text-[#FFF9EF] border border-[#E5BE45]/40 font-bold text-xs inline-flex items-center justify-center transition-colors"
        >
          Export Activity Roster (.xlsx)
        </a>
      </div>

      <div className="p-5 rounded-2xl bg-[#1A1512] border border-[#D4A72C]/30 overflow-x-auto">
        {roster.length === 0 ? (
          <p className="text-sm text-[#FFF9EF]/65 text-center py-6">
            No registrations yet.
          </p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#D4A72C]/25 text-[#E5BE45] uppercase tracking-wider">
                <th className="pb-3 pr-4">Pass Code</th>
                <th className="pb-3 pr-4">Student</th>
                <th className="pb-3 pr-4">Institution</th>
                <th className="pb-3 pr-4">Status</th>
                <th className="pb-3">Check-In</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D4A72C]/15">
              {roster.map((r) => (
                <tr key={r.registrationId}>
                  <td className="py-3 pr-4 font-mono text-[#E5BE45]">
                    {r.registrationCode}
                  </td>
                  <td className="py-3 pr-4 text-[#FFF9EF] font-semibold">{r.name}</td>
                  <td className="py-3 pr-4 text-[#FFF9EF]/80">{r.institution || "-"}</td>
                  <td className="py-3 pr-4">{r.status}</td>
                  <td className="py-3">
                    {r.checkedInAt ? formatISTTime(r.checkedInAt) : "Not checked in"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
