import { notFound } from "next/navigation";
import Link from "next/link";
import { authorizeEventCoordinator } from "@/lib/auth/permissions";
import { getEventAdminById } from "@/db/queries/events";
import { getEventRoster } from "@/db/queries/dashboard";
import { formatISTTime } from "@/lib/date";
import { CoordinatorSubmissions } from "./coordinator-submissions";
import { ArrowLeft, QrCode, CheckCircle2 } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function CoordinatorEventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const authz = await authorizeEventCoordinator(id);
  if (!authz) notFound();

  const [ev, roster] = await Promise.all([
    getEventAdminById(id),
    getEventRoster(id),
  ]);
  if (!ev) notFound();

  const confirmedRoster = roster.filter((r) => r.status === "CONFIRMED");
  const checkedInCount = confirmedRoster.filter((r) => r.checkedInAt).length;
  const isFacultyOrAdmin = authz.slot === "FACULTY" || authz.slot === "ADMIN";

  return (
    <div className="space-y-8">
      <Link
        href="/coordinator"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-400 hover:underline"
      >
        <ArrowLeft className="w-4 h-4" /> Back to My Assigned Events
      </Link>

      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-sky-400">
            Assigned Slot: {authz.slot}
          </span>
          <h1 className="font-serif text-3xl font-bold text-white mt-1">
            {ev.title}
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            {checkedInCount} checked in of {confirmedRoster.length} confirmed ({ev.capacity} capacity)
          </p>
        </div>

        <Link
          href={`/coordinator/events/${ev.id}/check-in`}
          className="min-h-[46px] px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 shrink-0"
        >
          <QrCode className="w-4 h-4" /> Open QR &amp; Roster Check-In
        </Link>
      </div>

      {/* Media & Faculty Content Tools */}
      <CoordinatorSubmissions event={ev} isFacultyOrAdmin={isFacultyOrAdmin} />

      {/* Scoped Roster Table */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <h2 className="font-serif text-xl font-bold text-white">
          Confirmed Participants Roster
        </h2>
        {confirmedRoster.length === 0 ? (
          <p className="text-sm text-slate-400">No confirmed registrations yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider">
                  <th className="pb-3 pr-4">Pass Code</th>
                  <th className="pb-3 pr-4">Student</th>
                  <th className="pb-3 pr-4">Institution</th>
                  <th className="pb-3">Check-In</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {confirmedRoster.map((row) => (
                  <tr key={row.registrationId}>
                    <td className="py-3 pr-4 font-mono text-sky-300">
                      {row.registrationCode}
                    </td>
                    <td className="py-3 pr-4">
                      <strong className="text-white block">{row.name}</strong>
                      <span className="text-slate-400">
                        {row.department || ""} {row.year ? `• ${row.year}` : ""}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-slate-300">
                      {row.institution || "-"}
                    </td>
                    <td className="py-3">
                      {row.checkedInAt ? (
                        <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {formatISTTime(row.checkedInAt)}
                        </span>
                      ) : (
                        <span className="text-slate-500">Not checked in</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
