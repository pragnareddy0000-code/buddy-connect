import Link from "next/link";
import { requireAuth } from "@/lib/auth/permissions";
import { getProgramSettings } from "@/db/queries/events";
import { getMyBuddyConnectData } from "@/db/queries/registrations";
import { CertificateClaimButton } from "./certificate-claim-button";
import { Award } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function DashboardCertificatesPage() {
  const user = await requireAuth();
  const [settings, data] = await Promise.all([
    getProgramSettings(),
    getMyBuddyConnectData(user.id),
  ]);

  const attendedRegs = data.registrations.filter(
    (r) => r.status === "CONFIRMED" && r.checkedInAt !== null
  );

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-800 pb-5">
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-sky-400">
          My Buddy Connect
        </span>
        <h1 className="font-serif text-3xl font-bold text-white mt-1">
          Attendance Certificates
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Optional verifiable certificates issued once per attended activity.
        </p>
      </div>

      {!settings?.certificatesEnabled ? (
        <div className="p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center text-sm text-slate-400">
          Attendance certificates are currently turned off by the program organizers.
        </div>
      ) : attendedRegs.length === 0 ? (
        <div className="p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center text-sm text-slate-400">
          Certificates appear here after you check in at an activity desk.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {attendedRegs.map((reg) => (
            <div
              key={reg.id}
              className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4"
            >
              <div className="flex items-start gap-3">
                <Award className="w-6 h-6 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-serif text-xl font-bold text-white">
                    {reg.event.title}
                  </h2>
                  <p className="text-xs text-slate-400">
                    Pass {reg.registrationCode} • Attended
                  </p>
                </div>
              </div>

              {reg.certificateCode ? (
                <div className="p-3.5 rounded-xl bg-slate-950 border border-emerald-500/30 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="text-slate-400 block">Verification Code</span>
                    <strong className="font-mono text-emerald-300">
                      {reg.certificateCode}
                    </strong>
                  </div>
                  <Link
                    href={`/verify/${encodeURIComponent(reg.certificateCode)}`}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold"
                  >
                    View / Verify
                  </Link>
                </div>
              ) : (
                <CertificateClaimButton registrationId={reg.id} />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
