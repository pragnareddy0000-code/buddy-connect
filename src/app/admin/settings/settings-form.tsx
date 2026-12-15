"use client";

import { useActionState } from "react";
import { updateProgramSettingsAction } from "@/actions/settings";
import type { ProgramSettings } from "@/db/schema";
import { AlertCircle, CheckCircle2 } from "lucide-react";

export function SettingsForm({ settings }: { settings: ProgramSettings | null }) {
  const [state, formAction, isPending] = useActionState(
    updateProgramSettingsAction,
    null
  );

  return (
    <div className="space-y-6">
      <form
        action={formAction}
        className="p-6 rounded-2xl bg-[#1A1512] border border-[#D4A72C]/30 space-y-5"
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
          <label className="text-xs font-semibold uppercase tracking-wider text-[#E5BE45] block mb-1.5">
            Campus Name *
          </label>
          <input
            type="text"
            name="campusName"
            required
            defaultValue={settings?.campusName || "Host Campus"}
            className="w-full px-3.5 py-2.5 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-sm text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
          />
        </div>

        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-[#E5BE45] block mb-1.5">
            Campus Address
          </label>
          <input
            type="text"
            name="campusAddress"
            defaultValue={settings?.campusAddress || ""}
            className="w-full px-3.5 py-2.5 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-sm text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
          />
        </div>

        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-[#E5BE45] block mb-1.5">
            Arrival Directions
          </label>
          <textarea
            name="campusDirections"
            rows={2}
            defaultValue={settings?.campusDirections || ""}
            className="w-full px-3.5 py-2.5 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-sm text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-[#E5BE45] block mb-1.5">
              Campus Latitude *
            </label>
            <input
              type="number"
              step="any"
              name="campusLat"
              required
              defaultValue={settings?.campusLat ?? 14.1652}
              className="w-full px-3.5 py-2.5 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-sm text-[#FFF9EF] font-mono focus:outline-none focus:border-[#E5BE45]"
            />
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-[#E5BE45] block mb-1.5">
              Campus Longitude *
            </label>
            <input
              type="number"
              step="any"
              name="campusLng"
              required
              defaultValue={settings?.campusLng ?? 77.8117}
              className="w-full px-3.5 py-2.5 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-sm text-[#FFF9EF] font-mono focus:outline-none focus:border-[#E5BE45]"
            />
          </div>
        </div>

        <label className="flex items-center gap-3 p-3.5 rounded-xl bg-[#111111] border border-[#D4A72C]/25 cursor-pointer">
          <input
            type="checkbox"
            name="campusConfirmed"
            defaultChecked={settings?.campusConfirmed ?? false}
            className="w-4 h-4 rounded border-[#D4A72C]/40 accent-[#E5BE45]"
          />
          <span className="text-xs text-[#FFF9EF]/85">
            Confirm campus reference coordinates
          </span>
        </label>

        <label className="flex items-center gap-3 p-3.5 rounded-xl bg-[#111111] border border-[#D4A72C]/25 cursor-pointer">
          <input
            type="checkbox"
            name="certificatesEnabled"
            defaultChecked={settings?.certificatesEnabled ?? false}
            className="w-4 h-4 rounded border-[#D4A72C]/40 accent-[#E5BE45]"
          />
          <span className="text-xs text-[#FFF9EF]/85">
            Enable optional attendance certificates (issued only for checked-in activities)
          </span>
        </label>

        <button
          type="submit"
          disabled={isPending}
          className="min-h-[44px] px-6 py-2.5 rounded-full bg-[#9E1B23] hover:bg-[#6E1018] text-[#FFF9EF] border border-[#E5BE45]/40 font-bold text-xs uppercase tracking-wider cursor-pointer disabled:opacity-50 transition-colors"
        >
          {isPending ? "Saving..." : "Save Settings"}
        </button>
      </form>
    </div>
  );
}
