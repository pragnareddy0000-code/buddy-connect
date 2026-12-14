import Link from "next/link";
import { requireAuth } from "@/lib/auth/permissions";
import { getMyBuddyConnectData } from "@/db/queries/registrations";
import { QrPassCard } from "@/components/buddy/qr-pass-card";

export const dynamic = "force-dynamic";

export default async function DashboardRegistrationsPage() {
  const user = await requireAuth();
  const data = await getMyBuddyConnectData(user.id);

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-800 pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-sky-400">
            My Buddy Connect
          </span>
          <h1 className="font-serif text-3xl font-bold text-white mt-1">
            All Registrations &amp; Passes
          </h1>
        </div>
        <Link
          href="/register"
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs inline-flex items-center justify-center"
        >
          + Register for Activities
        </Link>
      </div>

      {data.registrations.length === 0 ? (
        <div className="p-10 rounded-2xl bg-slate-900 border border-slate-800 text-center text-sm text-slate-400">
          No registrations found.
        </div>
      ) : (
        <div className="space-y-5">
          {data.registrations.map((reg) => (
            <QrPassCard key={reg.id} registration={reg} />
          ))}
        </div>
      )}
    </div>
  );
}
