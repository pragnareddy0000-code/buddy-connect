"use client";

import { useActionState } from "react";
import { updateProfileAction } from "@/actions/auth";
import type { Profile } from "@/db/schema";
import { AlertCircle, CheckCircle2 } from "lucide-react";

interface ProfileFormsProps {
  user: Profile;
}

export function ProfileForms({ user }: ProfileFormsProps) {
  const [profileState, profileAction, profilePending] = useActionState(
    updateProfileAction,
    null
  );

  return (
    <div className="space-y-8">
      <form
        action={profileAction}
        className="p-6 rounded-2xl bg-[#1A1512] border border-[#D4A72C]/30 space-y-4"
      >
        <h2 className="font-serif text-2xl font-bold text-[#FFF9EF]">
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
            <label className="text-xs font-semibold uppercase tracking-wider text-[#E5BE45] block mb-1.5">
              Full Name *
            </label>
            <input
              type="text"
              name="name"
              required
              defaultValue={user.name}
              className="w-full px-3.5 py-2.5 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-sm text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
            />
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-[#FFF9EF]/60 block mb-1.5">
              Email (Verified Login)
            </label>
            <input
              type="email"
              disabled
              value={user.email}
              className="w-full px-3.5 py-2.5 bg-[#111111]/60 border border-[#D4A72C]/15 rounded-xl text-sm text-[#FFF9EF]/55"
            />
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-[#E5BE45] block mb-1.5">
              Institution *
            </label>
            <input
              type="text"
              name="institution"
              required
              defaultValue={user.institution || ""}
              className="w-full px-3.5 py-2.5 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-sm text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
            />
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-[#E5BE45] block mb-1.5">
              Department *
            </label>
            <input
              type="text"
              name="department"
              required
              defaultValue={user.department || ""}
              className="w-full px-3.5 py-2.5 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-sm text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
            />
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-[#E5BE45] block mb-1.5">
              Year of Study *
            </label>
            <input
              type="text"
              name="year"
              required
              defaultValue={user.year || ""}
              className="w-full px-3.5 py-2.5 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-sm text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={profilePending}
          className="min-h-[44px] px-6 py-2.5 rounded-full bg-[#9E1B23] hover:bg-[#6E1018] text-[#FFF9EF] border border-[#E5BE45]/40 font-bold text-xs uppercase tracking-wider cursor-pointer disabled:opacity-50 transition-colors"
        >
          {profilePending ? "Saving..." : "Save Profile"}
        </button>
      </form>
    </div>
  );
}
