import Link from "next/link";
import { requireSession } from "@/lib/auth/permissions";
import { REGISTRATIONS_COMING_SOON } from "@/config/site";
import {
  getMyBuddyConnectData,
  getParticipantDashboardStats,
} from "@/db/queries/registrations";
import { QrPassCard } from "@/components/buddy/qr-pass-card";
import { MailWarning, ArrowRight } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await requireSession();
  const [stats, data] = await Promise.all([
    getParticipantDashboardStats(session.user.id),
    getMyBuddyConnectData(session.user.id),
  ]);

  const confirmedPasses = data.registrations.filter(
    (r) => r.status === "CONFIRMED"
  );

  return (
    <div className="space-y-8">
      {!session.emailVerified && (
        <div className="p-4 rounded-2xl bg-amber-950/60 border border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-100">
          <div className="flex items-start gap-2.5">
            <MailWarning className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <span>
              Your email is not verified yet. Verify your email to register for activities.
            </span>
          </div>
          <Link
            href="/auth/verify-email"
            className="px-4 py-2 rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-[#F8FAFF] font-bold shrink-0 text-center"
          >
            Verify Email
          </Link>
        </div>
      )}

      {/* Welcome Header */}
      <div className="p-6 sm:p-8 rounded-2xl bg-[#132242] border border-[#3B82F6]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.25em] text-[#FB923C]">
            My Buddy Connect
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#F8FAFF] mt-1">
            Welcome, {session.user.name}
          </h1>
          <p className="text-xs text-[#F8FAFF]/65 mt-1">
            {session.user.institution || "Add your institution in Profile"} •{" "}
            {session.user.department || "Department"} • {session.user.year || "Year"}
          </p>
        </div>

        {REGISTRATIONS_COMING_SOON ? (
          <span className="w-full sm:w-auto min-h-[46px] px-6 py-3 rounded-full bg-[#0B162C] text-[#FB923C] border border-[#FB923C]/40 font-bold text-xs uppercase tracking-widest inline-flex items-center justify-center shrink-0">
            Registrations Coming Soon
          </span>
        ) : (
          <Link
            href="/register"
            className="w-full sm:w-auto min-h-[46px] px-6 py-3 rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-[#F8FAFF] border border-[#FB923C]/40 font-bold text-xs uppercase tracking-widest inline-flex items-center justify-center gap-2 shrink-0 transition-colors"
          >
            Register for Activities <ArrowRight className="w-4 h-4" />
          </Link>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-[#132242] border border-[#3B82F6]/25 border-l-2 border-l-[#3B82F6]">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#FB923C]">
            Confirmed Passes
          </span>
          <div className="font-serif text-4xl font-bold text-[#F8FAFF] mt-2">
            {stats.confirmedCount}
          </div>
        </div>
        <div className="p-5 rounded-2xl bg-[#132242] border border-[#3B82F6]/25 border-l-2 border-l-[#3B82F6]">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#FB923C]">
            Checked In
          </span>
          <div className="font-serif text-4xl font-bold text-emerald-400 mt-2">
            {stats.attendedCount}
          </div>
        </div>
        <div className="p-5 rounded-2xl bg-[#132242] border border-[#3B82F6]/25 border-l-2 border-l-[#3B82F6]">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#FB923C]">
            Certificates
          </span>
          <div className="font-serif text-4xl font-bold text-[#FB923C] mt-2">
            {stats.certificatesCount}
          </div>
        </div>
      </div>

      {/* Confirmed Passes & Reminders */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif text-2xl font-bold text-[#F8FAFF]">
            Your Confirmed Activity Passes
          </h2>
          <Link
            href="/dashboard/registrations"
            className="text-xs font-semibold text-[#FB923C] hover:underline"
          >
            View all history →
          </Link>
        </div>

        {confirmedPasses.length === 0 ? (
          <div className="p-10 rounded-2xl bg-[#132242] border border-[#3B82F6]/25 text-center space-y-3">
            <p className="text-sm text-[#F8FAFF]/65">
              {REGISTRATIONS_COMING_SOON
                ? "Activity registrations are coming soon."
                : "You have no active registrations yet."}
            </p>
            {REGISTRATIONS_COMING_SOON ? (
              <span className="inline-flex items-center justify-center min-h-[44px] px-6 rounded-full bg-[#0B162C] text-[#FB923C] border border-[#FB923C]/40 font-bold text-xs uppercase tracking-wider">
                Coming Soon
              </span>
            ) : (
              <Link
                href="/register"
                className="inline-flex items-center justify-center min-h-[44px] px-6 rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-[#F8FAFF] border border-[#FB923C]/40 font-bold text-xs uppercase tracking-wider transition-colors"
              >
                Register free now
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-5">
            {confirmedPasses.map((reg) => (
              <QrPassCard key={reg.id} registration={reg} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
