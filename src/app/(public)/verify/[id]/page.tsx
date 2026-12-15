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
        <div className="p-8 rounded-2xl bg-[#1A1512] border border-red-500/30 space-y-4">
          <XCircle className="w-12 h-12 text-red-400 mx-auto" />
          <h1 className="font-serif text-2xl font-bold text-[#FFF9EF]">
            Certificate Not Found
          </h1>
          <p className="text-sm text-[#FFF9EF]/65">
            No Buddy Connect 2026 attendance certificate matches that verification code.
          </p>
          <Link
            href="/"
            className="inline-flex px-5 py-2.5 rounded-full bg-[#9E1B23] hover:bg-[#6E1018] text-[#FFF9EF] border border-[#E5BE45]/40 font-bold text-xs uppercase tracking-wider"
          >
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto px-4 pt-28 pb-16">
      <div className="p-8 rounded-2xl bg-[#1A1512] border border-[#D4A72C]/40 space-y-6 text-center shadow-2xl">
        <Award className="w-14 h-14 text-[#E5BE45] mx-auto" />
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-400">
            Verified Attendance Certificate
          </span>
          <h1 className="font-serif text-3xl font-bold text-[#FFF9EF] mt-2">
            {cert.recipientName}
          </h1>
          {cert.institution && (
            <p className="text-sm text-[#FFF9EF]/75 mt-1">{cert.institution}</p>
          )}
        </div>

        <div className="p-4 rounded-xl bg-[#111111] border border-[#D4A72C]/25 space-y-2 text-xs text-left">
          <div className="flex justify-between">
            <span className="text-[#FFF9EF]/60">Program</span>
            <strong className="text-[#FFF9EF]">Buddy Connect 2026</strong>
          </div>
          <div className="flex justify-between">
            <span className="text-[#FFF9EF]/60">Activity</span>
            <strong className="text-[#FFF9EF]">{cert.eventTitle}</strong>
          </div>
          <div className="flex justify-between">
            <span className="text-[#FFF9EF]/60">Verification Code</span>
            <strong className="font-mono text-[#E5BE45]">{cert.verificationCode}</strong>
          </div>
          <div className="flex justify-between">
            <span className="text-[#FFF9EF]/60">Issued (IST)</span>
            <span className="text-[#FFF9EF]/85">{formatISTDateTime(cert.issuedAt)}</span>
          </div>
        </div>

        <Link
          href="/"
          className="inline-block text-xs font-semibold text-[#E5BE45] hover:underline"
        >
          ← Back to Buddy Connect 2026
        </Link>
      </div>
    </div>
  );
}
