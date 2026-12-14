"use client";

import { useActionState, useState } from "react";
import { setEventStatusAction } from "@/actions/events";
import { assignEventCoordinatorsAction } from "@/actions/coordinators";
import type { Profile } from "@/db/schema";
import { AlertCircle, CheckCircle2 } from "lucide-react";

interface AssignedCoord {
  slot: "FACULTY" | "STUDENT_1" | "STUDENT_2";
  userId: string;
  duty: string;
  name: string;
}

interface EventAdminControlsProps {
  eventId: string;
  status: "DRAFT" | "PUBLISHED" | "COMPLETED";
  facultyOptions: Profile[];
  studentOptions: Profile[];
  currentCoordinators: AssignedCoord[];
}

export function EventAdminControls({
  eventId,
  status,
  facultyOptions,
  studentOptions,
  currentCoordinators,
}: EventAdminControlsProps) {
  const [statusError, setStatusError] = useState<string | null>(null);
  const [statusLoading, setStatusLoading] = useState(false);

  const [coordState, coordAction, coordPending] = useActionState(
    assignEventCoordinatorsAction,
    null
  );

  const currentFaculty = currentCoordinators.find((c) => c.slot === "FACULTY");
  const currentStudent1 = currentCoordinators.find((c) => c.slot === "STUDENT_1");
  const currentStudent2 = currentCoordinators.find((c) => c.slot === "STUDENT_2");

  async function handleStatusChange(next: "DRAFT" | "PUBLISHED" | "COMPLETED") {
    setStatusError(null);
    setStatusLoading(true);
    try {
      const res = await setEventStatusAction(eventId, next);
      if (res.error) {
        setStatusError(res.error);
      }
    } finally {
      setStatusLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Publication Status Control */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-xl font-bold text-white">
              Publication Status
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Requires 1 active Faculty Coordinator, 1–2 active Student Coordinators, distinct people, non-empty duties, and at least one IST schedule slot.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {status !== "PUBLISHED" && (
              <button
                type="button"
                disabled={statusLoading}
                onClick={() => handleStatusChange("PUBLISHED")}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer disabled:opacity-50"
              >
                Publish Activity
              </button>
            )}
            {status !== "DRAFT" && (
              <button
                type="button"
                disabled={statusLoading}
                onClick={() => handleStatusChange("DRAFT")}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 font-bold text-xs cursor-pointer disabled:opacity-50"
              >
                Return to Draft
              </button>
            )}
            {status === "PUBLISHED" && (
              <button
                type="button"
                disabled={statusLoading}
                onClick={() => handleStatusChange("COMPLETED")}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/40 text-purple-300 font-bold text-xs cursor-pointer disabled:opacity-50"
              >
                Mark Completed
              </button>
            )}
          </div>
        </div>

        {statusError && (
          <div className="p-3.5 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{statusError}</span>
          </div>
        )}
      </div>

      {/* Atomic Coordinator Assignment Form */}
      <form
        action={coordAction}
        className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5"
      >
        <input type="hidden" name="eventId" value={eventId} />

        <div>
          <h2 className="font-serif text-xl font-bold text-white">
            Coordinator Staffing (Atomic Assignment)
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Promote faculty and student accounts under Admin → Coordinators before selecting them here.
          </p>
        </div>

        {coordState?.error && (
          <div className="p-3.5 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{coordState.error}</span>
          </div>
        )}

        {coordState?.success && (
          <div className="p-3.5 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-xs text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              Coordinators updated atomically.
              {coordState.revertedToDraft
                ? " Event was returned to DRAFT because required staffing was removed."
                : ""}
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-950 border border-slate-800">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-sky-400 block mb-1.5">
              Faculty Coordinator (Required to publish)
            </label>
            <select
              name="facultyUserId"
              defaultValue={currentFaculty?.userId || ""}
              className="w-full px-3 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white"
            >
              <option value="">-- Unassigned --</option>
              {facultyOptions.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.email})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 block mb-1.5">
              Faculty Duty
            </label>
            <input
              type="text"
              name="facultyDuty"
              defaultValue={currentFaculty?.duty || ""}
              placeholder="e.g. Guide group formation & oversee safety"
              className="w-full px-3 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-950 border border-slate-800">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-sky-400 block mb-1.5">
              Student Coordinator 1 (Required to publish)
            </label>
            <select
              name="student1UserId"
              defaultValue={currentStudent1?.userId || ""}
              className="w-full px-3 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white"
            >
              <option value="">-- Unassigned --</option>
              {studentOptions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.email})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 block mb-1.5">
              Student 1 Duty
            </label>
            <input
              type="text"
              name="student1Duty"
              defaultValue={currentStudent1?.duty || ""}
              placeholder="e.g. Welcome and check in participants"
              className="w-full px-3 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-950 border border-slate-800">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 block mb-1.5">
              Student Coordinator 2 (Optional)
            </label>
            <select
              name="student2UserId"
              defaultValue={currentStudent2?.userId || ""}
              className="w-full px-3 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white"
            >
              <option value="">-- Unassigned --</option>
              {studentOptions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.email})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 block mb-1.5">
              Student 2 Duty
            </label>
            <input
              type="text"
              name="student2Duty"
              defaultValue={currentStudent2?.duty || ""}
              placeholder="e.g. Support logistics and headcounts"
              className="w-full px-3 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={coordPending}
          className="min-h-[44px] px-6 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs uppercase tracking-wider cursor-pointer disabled:opacity-50"
        >
          {coordPending ? "Saving Staffing..." : "Save Coordinator Assignment"}
        </button>
      </form>
    </div>
  );
}
