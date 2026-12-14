import { getProgramSettings } from "@/db/queries/events";
import { checkStorageAvailability, BUCKETS } from "@/lib/storage/client";
import { SettingsForm } from "./settings-form";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const [settings, publicStorage, privateStorage] = await Promise.all([
    getProgramSettings(),
    checkStorageAvailability(BUCKETS.PUBLIC),
    checkStorageAvailability(BUCKETS.PRIVATE),
  ]);

  return (
    <div className="space-y-8 max-w-3xl">
      <div className="border-b border-slate-800 pb-6">
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-sky-400">
          Buddy Connect 2026
        </span>
        <h1 className="font-serif text-3xl font-bold text-white mt-1">
          Program &amp; Campus Settings
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Confirm campus coordinates for the Haversine distance draw, manage origin retention, and toggle optional certificates.
        </p>
      </div>

      {/* Object Storage Health Check */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
        <div>
          <span className="text-slate-400 uppercase font-bold block mb-1">
            Public Storage Bucket
          </span>
          <span className={publicStorage.available ? "text-emerald-400 font-semibold" : "text-red-400"}>
            {publicStorage.available
              ? `Available (${BUCKETS.PUBLIC})`
              : `Unavailable: ${publicStorage.reason}`}
          </span>
        </div>
        <div>
          <span className="text-slate-400 uppercase font-bold block mb-1">
            Private Storage Bucket
          </span>
          <span className={privateStorage.available ? "text-emerald-400 font-semibold" : "text-red-400"}>
            {privateStorage.available
              ? `Available (${BUCKETS.PRIVATE})`
              : `Unavailable: ${privateStorage.reason}`}
          </span>
        </div>
      </div>

      <SettingsForm settings={settings} />
    </div>
  );
}
