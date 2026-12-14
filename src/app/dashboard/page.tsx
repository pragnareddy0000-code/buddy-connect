import Link from "next/link";
import { requireSession } from "@/lib/auth/permissions";
import {
  getMyBuddyConnectData,
  getParticipantDashboardStats,
} from "@/db/queries/registrations";
import { QrPassCard } from "@/components/buddy/qr-pass-card";
import { MapPin, MailWarning, ArrowRight, CheckCircle2, AlertTriangle } from "lucide-react";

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
              Your email is not verified yet. Verify your email to register for activities and qualify for the distance draw.
            </span>
          </div>
          <Link
            href="/auth/verify-email"
            className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 font-bold shrink-0 text-center"
          >
            Verify Email
          </Link>
        </div>
      )}

      {/* Welcome Header */}
      <div className="p-6 sm:p-8 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-sky-400">
            My Buddy Connect
          </span>
          <h1 className="font-serif text-3xl font-bold text-white mt-1">
            Welcome, {session.user.name}
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            {session.user.institution || "Add your institution in Profile"} •{" "}
            {session.user.department || "Department"} • {session.user.year || "Year"}
          </p>
        </div>

        <Link
          href="/register"
          className="min-h-[46px] px-5 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 shrink-0"
        >
          Register for Activities <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Confirmed Passes
          </span>
          <div className="font-serif text-3xl font-bold text-white mt-2">
            {stats.confirmedCount}
          </div>
        </div>
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Checked In
          </span>
          <div className="font-serif text-3xl font-bold text-emerald-400 mt-2">
            {stats.attendedCount}
          </div>
        </div>
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Certificates
          </span>
          <div className="font-serif text-3xl font-bold text-sky-300 mt-2">
            {stats.certificatesCount}
          </div>
        </div>
      </div>

      {/* Recorded Travel Origin Locality (Before Cutoff) */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <MapPin className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs">
            <div className="font-bold text-sm text-white">
              Distance Draw Travel Origin
            </div>
            {!data.travelOrigin || !data.travelOrigin.optedIn ? (
              <p className="text-slate-400">
                Not entered (optional). You can opt in anytime before the draw cutoff.
              </p>
            ) : data.travelOrigin.reviewStatus === "VERIFIED" ? (
              <p className="text-emerald-300 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                Recorded locality: {data.travelOrigin.localityName},{" "}
                {data.travelOrigin.localityState}
                {data.travelOrigin.calculatedDistanceKm != null
                  ? ` (~${data.travelOrigin.calculatedDistanceKm.toFixed(1)} km straight-line approx.)`
                  : ""}
              </p>
            ) : (
              <p className="text-amber-300 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                Submitted ({data.travelOrigin.town || data.travelOrigin.pinCode}) — status:{" "}
                {data.travelOrigin.reviewStatus}. Update or await admin verification before cutoff.
              </p>
            )}
          </div>
        </div>

        <Link
          href="/dashboard/profile"
          className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold shrink-0 text-center"
        >
          Update Profile / Origin
        </Link>
      </div>

      {/* Confirmed Passes & Reminders */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl font-bold text-white">
            Your Confirmed Activity Passes
          </h2>
          <Link
            href="/dashboard/registrations"
            className="text-xs font-semibold text-sky-400 hover:underline"
          >
            View all history →
          </Link>
        </div>

        {confirmedPasses.length === 0 ? (
          <div className="p-10 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-3">
            <p className="text-sm text-slate-400">
              You have no active registrations yet.
            </p>
            <Link
              href="/register"
              className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-xl bg-sky-500 text-slate-950 font-bold text-xs"
            >
              Register free now
            </Link>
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
