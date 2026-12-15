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
      <div className="border-b border-[#D4A72C]/25 pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.25em] text-[#E5BE45]">
            My Buddy Connect
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#FFF9EF] mt-1">
            All Registrations &amp; Passes
          </h1>
        </div>
        <Link
          href="/register"
          className="min-h-[44px] px-6 py-2.5 rounded-full bg-[#9E1B23] hover:bg-[#6E1018] text-[#FFF9EF] border border-[#E5BE45]/40 font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center transition-colors"
        >
          + Register for Activities
        </Link>
      </div>

      {data.registrations.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[#1A1512] border border-[#D4A72C]/25 text-center text-sm text-[#FFF9EF]/65">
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
