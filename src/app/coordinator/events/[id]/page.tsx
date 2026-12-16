import { notFound } from "next/navigation";
import Link from "next/link";
import { authorizeEventCoordinator } from "@/lib/auth/permissions";
import { getEventAdminById } from "@/db/queries/events";
import { getEventRoster } from "@/db/queries/dashboard";
import { formatISTTime } from "@/lib/date";
import { formatCoordinatorSlotLabel } from "@/lib/coordinator-labels";
import { CoordinatorSubmissions } from "./coordinator-submissions";
import { ArrowLeft, QrCode, CheckCircle2, Download } from "lucide-react";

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
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FB923C] uppercase tracking-wider hover:underline"
      >
        <ArrowLeft className="w-4 h-4" /> Back to My Assigned Events
      </Link>

      <div className="p-6 rounded-2xl bg-[#132242] border border-[#3B82F6]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#FB923C]">
            Assigned Slot: {formatCoordinatorSlotLabel(authz.slot)}
          </span>
          <h1 className="font-serif text-3xl font-bold text-[#F8FAFF] mt-1">
            {ev.title}
          </h1>
          <p className="text-xs text-[#F8FAFF]/65 mt-1">
            {checkedInCount} checked in of {confirmedRoster.length} confirmed
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          <a
            href={`/api/coordinator/participants/export?eventId=${encodeURIComponent(ev.id)}`}
            className="min-h-[46px] px-5 py-2.5 rounded-full bg-[#0B162C] border border-[#3B82F6]/35 hover:border-[#FB923C] text-[#F8FAFF] font-semibold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Download className="w-4 h-4 text-[#FB923C]" /> Export Excel (.xlsx)
          </a>
          <Link
            href={`/coordinator/events/${ev.id}/check-in`}
            className="min-h-[46px] px-5 py-2.5 rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-[#F8FAFF] border border-[#FB923C]/40 font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors"
          >
            <QrCode className="w-4 h-4" /> Open QR &amp; Roster Check-In
          </Link>
        </div>
      </div>

      {/* Media & Faculty Content Tools */}
      <CoordinatorSubmissions event={ev} isFacultyOrAdmin={isFacultyOrAdmin} />

      {/* Scoped Roster Table */}
      <div className="p-6 rounded-2xl bg-[#132242] border border-[#3B82F6]/30 space-y-4">
        <h2 className="font-serif text-2xl font-bold text-[#F8FAFF]">
          Confirmed Participants Roster
        </h2>
        {confirmedRoster.length === 0 ? (
          <p className="text-sm text-[#F8FAFF]/65">No confirmed registrations yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#3B82F6]/25 text-[#FB923C] uppercase tracking-wider">
                  <th className="pb-3 pr-4">Pass Code</th>
                  <th className="pb-3 pr-4">Student</th>
                  <th className="pb-3 pr-4">Institution</th>
                  <th className="pb-3">Check-In</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#3B82F6]/15">
                {confirmedRoster.map((row) => (
                  <tr key={row.registrationId}>
                    <td className="py-3 pr-4 font-mono text-[#FB923C]">
                      {row.registrationCode}
                    </td>
                    <td className="py-3 pr-4">
                      <strong className="text-[#F8FAFF] block">{row.name}</strong>
                      <span className="text-[#F8FAFF]/60">
                        {row.department || ""} {row.year ? `• ${row.year}` : ""}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-[#F8FAFF]/80">
                      {row.institution || "-"}
                    </td>
                    <td className="py-3">
                      {row.checkedInAt ? (
                        <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {formatISTTime(row.checkedInAt)}
                        </span>
                      ) : (
                        <span className="text-[#F8FAFF]/45">Not checked in</span>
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
