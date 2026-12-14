import { notFound } from "next/navigation";
import Link from "next/link";
import { authorizeEventCoordinator } from "@/lib/auth/permissions";
import { getEventAdminById } from "@/db/queries/events";
import { getEventRoster } from "@/db/queries/dashboard";
import { ScannerPanel } from "./scanner-panel";
import { ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function CoordinatorCheckInPage({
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

  const confirmed = roster.filter((r) => r.status === "CONFIRMED");

  return (
    <div className="space-y-6">
      <Link
        href={`/coordinator/events/${ev.id}`}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-400 hover:underline"
      >
        <ArrowLeft className="w-4 h-4" /> Back to {ev.title}
      </Link>

      <div>
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-sky-400">
          Scoped Attendance Desk
        </span>
        <h1 className="font-serif text-3xl font-bold text-white mt-1">
          {ev.title} — QR &amp; Roster Check-In
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Accepts valid passes for this activity only. Cancelled or wrong-event passes are rejected, and repeat scans show the original check-in time.
        </p>
      </div>

      <ScannerPanel
        eventId={ev.id}
        roster={confirmed.map((r) => ({
          registrationId: r.registrationId,
          registrationCode: r.registrationCode,
          name: r.name,
          institution: r.institution,
          checkedInAt: r.checkedInAt ? r.checkedInAt.toISOString() : null,
        }))}
      />
    </div>
  );
}
