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
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-400 hover:underline"
      >
        <ArrowLeft className="w-4 h-4" /> Back to {ev.title}
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <h1 className="font-serif text-3xl font-bold text-white">
            {ev.title} — Roster
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            {ev.confirmedCount} confirmed / {ev.capacity} capacity
          </p>
        </div>

        <a
          href={`/api/admin/events/${ev.id}/export`}
          className="min-h-[40px] px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs inline-flex items-center justify-center"
        >
          Export Activity Roster (.xlsx)
        </a>
      </div>

      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 overflow-x-auto">
        {roster.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-6">
            No registrations yet.
          </p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider">
                <th className="pb-3 pr-4">Pass Code</th>
                <th className="pb-3 pr-4">Student</th>
                <th className="pb-3 pr-4">Institution</th>
                <th className="pb-3 pr-4">Status</th>
                <th className="pb-3">Check-In</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {roster.map((r) => (
                <tr key={r.registrationId}>
                  <td className="py-3 pr-4 font-mono text-sky-300">
                    {r.registrationCode}
                  </td>
                  <td className="py-3 pr-4 text-white font-semibold">{r.name}</td>
                  <td className="py-3 pr-4 text-slate-300">{r.institution || "-"}</td>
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
