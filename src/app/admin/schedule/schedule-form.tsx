"use client";

import { useActionState } from "react";
import { createScheduleAction } from "@/actions/schedules";
import { AlertCircle, AlertTriangle, CheckCircle2 } from "lucide-react";

interface ScheduleFormProps {
  events: Array<{ id: string; title: string; venue: string }>;
}

export function ScheduleForm({ events }: ScheduleFormProps) {
  const [state, formAction, isPending] = useActionState(createScheduleAction, null);

  return (
    <form
      action={formAction}
      className="p-6 rounded-2xl bg-[#1A1512] border border-[#D4A72C]/30 space-y-4"
    >
      <h2 className="font-serif text-xl font-bold text-[#FFF9EF]">Add Schedule Slot (IST)</h2>

      {state?.error && (
        <div className="p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{state.error}</span>
        </div>
      )}
      {state?.warning && (
        <div className="p-3 rounded-xl bg-amber-950/60 border border-amber-500/40 text-xs text-amber-200 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{state.warning}</span>
        </div>
      )}
      {state?.success && !state.warning && (
        <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Schedule slot added.</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-[#E5BE45] block mb-1.5">
            Activity *
          </label>
          <select
            name="eventId"
            required
            className="w-full px-3 py-2.5 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-sm text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
          >
            <option value="">Select activity</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-[#E5BE45] block mb-1.5">
            Venue *
          </label>
          <input
            type="text"
            name="venue"
            required
            placeholder="Main Auditorium"
            className="w-full px-3 py-2.5 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-sm text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
          />
        </div>

        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-[#E5BE45] block mb-1.5">
            Session Label
          </label>
          <input
            type="text"
            name="sessionLabel"
            placeholder="e.g. Introductions"
            className="w-full px-3 py-2.5 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-sm text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
          />
        </div>

        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-[#E5BE45] block mb-1.5">
            Start Time (IST) *
          </label>
          <input
            type="datetime-local"
            name="startTime"
            required
            className="w-full px-3 py-2.5 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-sm text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
          />
        </div>

        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-[#E5BE45] block mb-1.5">
            End Time (IST) *
          </label>
          <input
            type="datetime-local"
            name="endTime"
            required
            className="w-full px-3 py-2.5 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-sm text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
          />
        </div>

        <div className="flex items-end">
          <button
            type="submit"
            disabled={isPending}
            className="w-full min-h-[42px] px-4 py-2.5 rounded-full bg-[#9E1B23] hover:bg-[#6E1018] text-[#FFF9EF] border border-[#E5BE45]/40 font-bold text-xs uppercase tracking-wider cursor-pointer disabled:opacity-50 transition-colors"
          >
            {isPending ? "Saving..." : "Add Slot"}
          </button>
        </div>
      </div>
    </form>
  );
}
