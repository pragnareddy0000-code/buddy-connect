import Link from "next/link";
import { requireAuth } from "@/lib/auth/permissions";
import { REGISTRATIONS_COMING_SOON } from "@/config/site";
import { getMyBuddyConnectData } from "@/db/queries/registrations";
import { QrPassCard } from "@/components/buddy/qr-pass-card";

export const dynamic = "force-dynamic";

export default async function DashboardRegistrationsPage() {
  const user = await requireAuth();
  const data = await getMyBuddyConnectData(user.id);

  return (
    <div className="space-y-6">
      <div className="border-b border-[#3B82F6]/25 pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.25em] text-[#FB923C]">
            My Buddy Connect
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#F8FAFF] mt-1">
            All Registrations &amp; Passes
          </h1>
        </div>
        {REGISTRATIONS_COMING_SOON ? (
          <span className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-full bg-[#0B162C] text-[#FB923C] border border-[#FB923C]/40 font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center shrink-0">
            Registrations Coming Soon
          </span>
        ) : (
          <Link
            href="/register"
            className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-[#F8FAFF] border border-[#FB923C]/40 font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center shrink-0 transition-colors"
          >
            + Register for Activities
          </Link>
        )}
      </div>

      {data.registrations.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[#132242] border border-[#3B82F6]/25 text-center text-sm text-[#F8FAFF]/65">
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
