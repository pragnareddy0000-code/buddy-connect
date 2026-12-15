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
      <div className="border-b border-[#3B82F6]/25 pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.25em] text-[#FB923C]">
            Optional Feature
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#F8FAFF] mt-1">
            Attendance Certificates
          </h1>
        </div>

        <div className="flex gap-2">
          <Link
            href="/admin/settings"
            className="min-h-[42px] px-4 py-2 rounded-full bg-[#132242] border border-[#3B82F6]/30 hover:border-[#FB923C] text-[#F8FAFF] text-xs font-semibold inline-flex items-center transition-colors"
          >
            Settings
          </Link>
          {settings?.certificatesEnabled && (
            <form action={handleBulkIssue}>
              <button
                type="submit"
                className="min-h-[42px] px-5 py-2 rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-[#F8FAFF] border border-[#FB923C]/40 font-bold text-xs uppercase tracking-wider cursor-pointer transition-colors"
              >
                Issue for All Attended ({attendedCount[0]?.count || 0})
              </button>
            </form>
          )}
        </div>
      </div>

      <div className="p-5 rounded-2xl bg-[#132242] border border-[#3B82F6]/30">
        {issued.length === 0 ? (
          <p className="text-sm text-[#F8FAFF]/65 text-center py-6">
            No attendance certificates issued yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#3B82F6]/25 text-[#FB923C] uppercase tracking-wider">
                  <th className="pb-3 pr-4">Verification Code</th>
                  <th className="pb-3 pr-4">Recipient</th>
                  <th className="pb-3 pr-4">Activity</th>
                  <th className="pb-3 pr-4">Issued (IST)</th>
                  <th className="pb-3 text-right">Verify</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#3B82F6]/15">
                {issued.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3 pr-4 font-mono text-[#FB923C]">
                      {c.verificationCode}
                    </td>
                    <td className="py-3 pr-4">
                      <strong className="text-[#F8FAFF] block">{c.recipientName}</strong>
                      <span className="text-[#F8FAFF]/60">{c.institution || "-"}</span>
                    </td>
                    <td className="py-3 pr-4 text-[#F8FAFF]/85">{c.eventTitle}</td>
                    <td className="py-3 pr-4 text-[#F8FAFF]/60">
                      {formatISTDateTime(c.issuedAt)}
                    </td>
                    <td className="py-3 text-right">
                      <Link
                        href={`/verify/${encodeURIComponent(c.verificationCode)}`}
                        className="text-[#FB923C] hover:underline font-semibold"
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
