import Link from "next/link";
import { db } from "@/db";
import { certificates, events, attendance, registrations } from "@/db/schema";
import { getProgramSettings } from "@/db/queries/events";
import { issueAllAttendedCertificatesAction } from "@/actions/certificates";
import { formatISTDateTime } from "@/lib/date";
import { desc, eq, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export default async function AdminCertificatesPage() {
  const [settings, issued, attendedCount] = await Promise.all([
    getProgramSettings(),
    db
      .select({
        id: certificates.id,
        verificationCode: certificates.verificationCode,
        recipientName: certificates.recipientName,
        institution: certificates.institution,
        issuedAt: certificates.issuedAt,
        eventTitle: events.title,
      })
      .from(certificates)
      .innerJoin(events, eq(certificates.eventId, events.id))
      .orderBy(desc(certificates.issuedAt)),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(attendance)
      .innerJoin(registrations, eq(attendance.registrationId, registrations.id))
      .where(eq(registrations.status, "CONFIRMED")),
  ]);

  async function handleBulkIssue() {
    "use server";
    await issueAllAttendedCertificatesAction();
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-800 pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-sky-400">
            Optional Feature
          </span>
          <h1 className="font-serif text-3xl font-bold text-white mt-1">
            Attendance Certificates
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Status: {settings?.certificatesEnabled ? "Enabled" : "Disabled"} (toggle in Admin Settings). One verifiable certificate per attended activity.
          </p>
        </div>

        <div className="flex gap-2">
          <Link
            href="/admin/settings"
            className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-800 text-white text-xs font-semibold inline-flex items-center"
          >
            Settings
          </Link>
          {settings?.certificatesEnabled && (
            <form action={handleBulkIssue}>
              <button
                type="submit"
                className="min-h-[42px] px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs cursor-pointer"
              >
                Issue for All Attended ({attendedCount[0]?.count || 0})
              </button>
            </form>
          )}
        </div>
      </div>

      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
        {issued.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-6">
            No attendance certificates issued yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider">
                  <th className="pb-3 pr-4">Verification Code</th>
                  <th className="pb-3 pr-4">Recipient</th>
                  <th className="pb-3 pr-4">Activity</th>
                  <th className="pb-3 pr-4">Issued (IST)</th>
                  <th className="pb-3 text-right">Verify</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {issued.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3 pr-4 font-mono text-sky-300">
                      {c.verificationCode}
                    </td>
                    <td className="py-3 pr-4">
                      <strong className="text-white block">{c.recipientName}</strong>
                      <span className="text-slate-400">{c.institution || "-"}</span>
                    </td>
                    <td className="py-3 pr-4 text-slate-200">{c.eventTitle}</td>
                    <td className="py-3 pr-4 text-slate-400">
                      {formatISTDateTime(c.issuedAt)}
                    </td>
                    <td className="py-3 text-right">
                      <Link
                        href={`/verify/${encodeURIComponent(c.verificationCode)}`}
                        className="text-sky-400 hover:underline font-semibold"
                      >
                        Verify Link →
                      </Link>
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
