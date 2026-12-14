"use client";

import { useActionState, useState } from "react";
import { updateProfileAction, saveTravelOriginAction } from "@/actions/auth";
import type { Profile, TravelOrigin } from "@/db/schema";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";

interface ProfileFormsProps {
  user: Profile;
  travelOrigin: (TravelOrigin & { localityName?: string | null; localityState?: string | null }) | null;
}

export function ProfileForms({ user, travelOrigin }: ProfileFormsProps) {
  const [profileState, profileAction, profilePending] = useActionState(
    updateProfileAction,
    null
  );
  const [originState, originAction, originPending] = useActionState(
    saveTravelOriginAction,
    null
  );
  const [optedIn, setOptedIn] = useState(travelOrigin?.optedIn ?? false);

  return (
    <div className="space-y-8">
      <form
        action={profileAction}
        className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4"
      >
        <h2 className="font-serif text-xl font-bold text-white">
          Student Details
        </h2>

        {profileState?.error && (
          <div className="p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{profileState.error}</span>
          </div>
        )}
        {profileState?.success && (
          <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-xs text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{profileState.message}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 block mb-1.5">
              Full Name *
            </label>
            <input
              type="text"
              name="name"
              required
              defaultValue={user.name}
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white"
            />
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 block mb-1.5">
              Email (Verified Login)
            </label>
            <input
              type="email"
              disabled
              value={user.email}
              className="w-full px-3.5 py-2.5 bg-slate-950/50 border border-slate-800 rounded-xl text-sm text-slate-400"
            />
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 block mb-1.5">
              Institution *
            </label>
            <input
              type="text"
              name="institution"
              required
              defaultValue={user.institution || ""}
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white"
            />
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 block mb-1.5">
              Department *
            </label>
            <input
              type="text"
              name="department"
              required
              defaultValue={user.department || ""}
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white"
            />
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 block mb-1.5">
              Year of Study *
            </label>
            <input
              type="text"
              name="year"
              required
              defaultValue={user.year || ""}
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={profilePending}
          className="min-h-[44px] px-6 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs uppercase tracking-wider cursor-pointer disabled:opacity-50"
        >
          {profilePending ? "Saving..." : "Save Profile"}
        </button>
      </form>

      <form
        action={originAction}
        className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4"
      >
        <h2 className="font-serif text-xl font-bold text-white">
          Travel Origin for Distance Draw (Optional)
        </h2>

        <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 flex items-start gap-2.5">
          <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
          <span>
            Only your starting town/state or PIN code is matched to a reviewed locality centre to compute approximate straight-line distance from campus. Precise home addresses and live GPS are never collected.
          </span>
        </div>

        {originState?.error && (
          <div className="p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{originState.error}</span>
          </div>
        )}
        {originState?.success && (
          <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-xs text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{originState.message}</span>
          </div>
        )}

        <label className="flex items-center gap-3 p-3 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer">
          <input
            type="checkbox"
            name="optedIn"
            value="true"
            checked={optedIn}
            onChange={(e) => setOptedIn(e.target.checked)}
            className="w-5 h-5 rounded border-slate-600"
          />
          <span className="text-sm text-white font-medium">
            Enter me in the distance-based random draw
          </span>
        </label>

        {optedIn && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 block mb-1.5">
                Starting Town / City
              </label>
              <input
                type="text"
                name="town"
                defaultValue={travelOrigin?.town || ""}
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 block mb-1.5">
                State
              </label>
              <input
                type="text"
                name="state"
                defaultValue={travelOrigin?.state || ""}
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 block mb-1.5">
                PIN Code (6 digits)
              </label>
              <input
                type="text"
                name="pinCode"
                pattern="\d{6}"
                defaultValue={travelOrigin?.pinCode || ""}
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white font-mono"
              />
            </div>
          </div>
        )}

        {travelOrigin && travelOrigin.optedIn && (
          <div className="text-xs text-slate-300 bg-slate-950 p-3 rounded-xl border border-slate-800">
            Current review status: <strong>{travelOrigin.reviewStatus}</strong>
            {travelOrigin.localityName
              ? ` • Matched locality: ${travelOrigin.localityName}, ${travelOrigin.localityState}`
              : ""}
            {travelOrigin.calculatedDistanceKm != null
              ? ` • Straight-line distance (approx.): ${travelOrigin.calculatedDistanceKm.toFixed(1)} km`
              : ""}
          </div>
        )}

        <button
          type="submit"
          disabled={originPending}
          className="min-h-[44px] px-6 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs uppercase tracking-wider cursor-pointer disabled:opacity-50"
        >
          {originPending ? "Saving..." : "Save Travel Origin"}
        </button>
      </form>
    </div>
  );
}
