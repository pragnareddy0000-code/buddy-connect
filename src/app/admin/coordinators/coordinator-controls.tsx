"use client";

import { useActionState } from "react";
import { updateAccountRoleAndStatusAction } from "@/actions/coordinators";
import type { Profile } from "@/db/schema";
import Link from "next/link";
import { AlertCircle, CheckCircle2 } from "lucide-react";

interface AccountRoleRowProps {
  profile: Profile;
  assignedEvents: Array<{
    eventId: string;
    eventTitle: string;
    eventStatus: string;
    slot: string;
    duty: string;
  }>;
}

export function AccountRoleRow({ profile, assignedEvents }: AccountRoleRowProps) {
  const [state, formAction, isPending] = useActionState(
    updateAccountRoleAndStatusAction,
    null
  );

  return (
    <form
      action={formAction}
      className="p-4 rounded-2xl bg-[#1A1512] border border-[#D4A72C]/25 space-y-3"
    >
      <input type="hidden" name="profileId" value={profile.id} />

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <strong className="text-[#FFF9EF] text-sm">{profile.name}</strong>
            {!profile.isActive && (
              <span className="px-2 py-0.5 rounded bg-red-950 text-red-300 border border-red-500/40 text-[10px] font-bold uppercase">
                Disabled
              </span>
            )}
          </div>
          <div className="text-xs text-[#FFF9EF]/65">
            {profile.email}
            {profile.institution ? ` • ${profile.institution}` : ""}
            {profile.department ? ` • ${profile.department}` : ""}
          </div>
          {assignedEvents.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {assignedEvents.map((a) => (
                <Link
                  key={`${a.eventId}-${a.slot}`}
                  href={`/admin/events/${a.eventId}`}
                  className="text-[11px] px-2 py-0.5 rounded bg-[#111111] border border-[#D4A72C]/25 text-[#E5BE45] hover:border-[#E5BE45]"
                >
                  {a.eventTitle} ({a.slot})
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            name="role"
            defaultValue={profile.role}
            className="px-3 py-2 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-xs text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
          >
            <option value="PARTICIPANT">Participant</option>
            <option value="STUDENT_COORDINATOR">Student Coordinator</option>
            <option value="FACULTY_COORDINATOR">Faculty Coordinator</option>
            <option value="ADMIN">Admin</option>
          </select>

          <select
            name="isActive"
            defaultValue={profile.isActive ? "true" : "false"}
            className="px-3 py-2 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-xs text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
          >
            <option value="true">Active</option>
            <option value="false">Disabled</option>
          </select>

          <button
            type="submit"
            disabled={isPending}
            className="min-h-[38px] px-4 py-2 rounded-full bg-[#9E1B23] hover:bg-[#6E1018] text-[#FFF9EF] border border-[#E5BE45]/40 font-bold text-xs cursor-pointer disabled:opacity-50"
          >
            {isPending ? "Saving..." : "Update"}
          </button>
        </div>
      </div>

      {state?.error && (
        <div className="text-xs text-red-300 flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{state.error}</span>
        </div>
      )}
      {state?.success && (
        <div className="text-xs text-emerald-300 flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>
            Account updated.
            {state.revertedToDraft
              ? " Affected published event(s) were returned to DRAFT."
              : ""}
          </span>
        </div>
      )}
    </form>
  );
}
