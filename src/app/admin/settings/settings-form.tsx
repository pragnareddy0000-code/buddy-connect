"use client";

import { useActionState, useState } from "react";
import { updateProgramSettingsAction } from "@/actions/settings";
import { purgeExpiredOriginsAction } from "@/actions/random-picker";
import { toISTDateTimeLocalValue } from "@/lib/date";
import type { ProgramSettings } from "@/db/schema";
import { AlertCircle, CheckCircle2, Trash2 } from "lucide-react";

export function SettingsForm({ settings }: { settings: ProgramSettings | null }) {
  const [state, formAction, isPending] = useActionState(
    updateProgramSettingsAction,
    null
  );
  const [purgeMsg, setPurgeMsg] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <form
        action={formAction}
        className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5"
      >
        {state?.error && (
          <div className="p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{state.error}</span>
          </div>
        )}
        {state?.success && (
          <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-xs text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{state.message}</span>
          </div>
        )}

        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 block mb-1.5">
            Campus Name *
          </label>
          <input
            type="text"
            name="campusName"
            required
            defaultValue={settings?.campusName || "Host Campus"}
            className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white"
          />
        </div>

        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 block mb-1.5">
            Campus Address
          </label>
          <input
            type="text"
            name="campusAddress"
            defaultValue={settings?.campusAddress || ""}
            className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white"
          />
        </div>

        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 block mb-1.5">
            Arrival Directions
          </label>
          <textarea
            name="campusDirections"
            rows={2}
            defaultValue={settings?.campusDirections || ""}
            className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 block mb-1.5">
              Campus Latitude *
            </label>
            <input
              type="number"
              step="any"
              name="campusLat"
              required
              defaultValue={settings?.campusLat ?? 14.1652}
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white font-mono"
            />
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 block mb-1.5">
              Campus Longitude *
            </label>
            <input
              type="number"
              step="any"
              name="campusLng"
              required
              defaultValue={settings?.campusLng ?? 77.8117}
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white font-mono"
            />
          </div>
        </div>

        <label className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer">
          <input
            type="checkbox"
            name="campusConfirmed"
            defaultChecked={settings?.campusConfirmed ?? false}
            className="w-4 h-4 rounded border-slate-600"
          />
          <span className="text-xs text-slate-200">
            Confirm campus reference coordinates for the distance-based random draw
          </span>
        </label>

        <label className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer">
          <input
            type="checkbox"
            name="certificatesEnabled"
            defaultChecked={settings?.certificatesEnabled ?? false}
            className="w-4 h-4 rounded border-slate-600"
          />
          <span className="text-xs text-slate-200">
            Enable optional attendance certificates (issued only for checked-in activities)
          </span>
        </label>

        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 block mb-1.5">
            Travel Origin Deletion Date (IST)
          </label>
          <input
            type="datetime-local"
            name="originRetentionDeleteAt"
            defaultValue={toISTDateTimeLocalValue(settings?.originRetentionDeleteAt)}
            className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white"
          />
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="min-h-[44px] px-6 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs uppercase tracking-wider cursor-pointer disabled:opacity-50"
        >
          {isPending ? "Saving..." : "Save Settings"}
        </button>
      </form>

      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="text-xs text-slate-300">
          <strong className="text-white block text-sm">
            Data Retention Purge
          </strong>
          Remove student travel origin records whose deletion date has passed.
          {purgeMsg && <span className="block text-sky-300 mt-1">{purgeMsg}</span>}
        </div>
        <button
          type="button"
          onClick={async () => {
            const res = await purgeExpiredOriginsAction();
            setPurgeMsg(res.error || res.message || "Done");
          }}
          className="min-h-[40px] px-4 py-2 rounded-xl bg-red-950/60 hover:bg-red-900/60 border border-red-500/30 text-red-300 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Trash2 className="w-3.5 h-3.5" /> Purge Expired Origins
        </button>
      </div>
    </div>
  );
}
