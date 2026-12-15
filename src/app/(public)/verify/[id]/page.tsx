import Link from "next/link";
import { db } from "@/db";
import { certificates, events } from "@/db/schema";
import { formatISTDateTime } from "@/lib/date";
import { eq } from "drizzle-orm";
import { Award, XCircle } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function VerifyCertificatePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const code = decodeURIComponent(id).trim().toUpperCase();

  const [cert] = await db
    .select({
      verificationCode: certificates.verificationCode,
      recipientName: certificates.recipientName,
      institution: certificates.institution,
      issuedAt: certificates.issuedAt,
      eventTitle: events.title,
    })
    .from(certificates)
    .innerJoin(events, eq(certificates.eventId, events.id))
    .where(eq(certificates.verificationCode, code))
    .limit(1);

  if (!cert) {
    return (
      <div className="max-w-lg mx-auto px-4 pt-28 pb-16 text-center">
        <div className="p-8 rounded-2xl bg-[#132242] border border-red-500/30 space-y-4">
          <XCircle className="w-12 h-12 text-red-400 mx-auto" />
          <h1 className="font-serif text-2xl font-bold text-[#F8FAFF]">
            Certificate Not Found
          </h1>
          <p className="text-sm text-[#F8FAFF]/65">
            No Buddy Connect 2026 attendance certificate matches that verification code.
          </p>
          <Link
            href="/"
            className="inline-flex px-5 py-2.5 rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-[#F8FAFF] border border-[#FB923C]/40 font-bold text-xs uppercase tracking-wider"
          >
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto px-4 pt-28 pb-16">
      <div className="p-8 rounded-2xl bg-[#132242] border border-[#3B82F6]/40 space-y-6 text-center shadow-2xl">
        <Award className="w-14 h-14 text-[#FB923C] mx-auto" />
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-400">
            Verified Attendance Certificate
          </span>
          <h1 className="font-serif text-3xl font-bold text-[#F8FAFF] mt-2">
            {cert.recipientName}
          </h1>
          {cert.institution && (
            <p className="text-sm text-[#F8FAFF]/75 mt-1">{cert.institution}</p>
          )}
        </div>

        <div className="p-4 rounded-xl bg-[#0B162C] border border-[#3B82F6]/25 space-y-2.5 text-xs text-left">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[#F8FAFF]/60">Program</span>
            <strong className="text-[#F8FAFF]">Buddy Connect 2026</strong>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[#F8FAFF]/60">Activity</span>
            <strong className="text-[#F8FAFF]">{cert.eventTitle}</strong>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[#F8FAFF]/60">Verification Code</span>
            <strong className="font-mono text-[#FB923C] break-all">{cert.verificationCode}</strong>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[#F8FAFF]/60">Issued (IST)</span>
            <span className="text-[#F8FAFF]/85">{formatISTDateTime(cert.issuedAt)}</span>
          </div>
        </div>

        <Link
          href="/"
          className="inline-block text-xs font-semibold text-[#FB923C] hover:underline"
        >
          ← Back to Buddy Connect 2026
        </Link>
      </div>
    </div>
  );
}
