"use client";

import { useState, useActionState } from "react";
import { useRouter } from "next/navigation";
import {
  adminCorrectParticipantAction,
  adminCancelRegistrationAction,
} from "@/actions/participants";
import { formatISTTime } from "@/lib/date";
import { CheckCircle2, Edit3, XCircle } from "lucide-react";

interface ParticipantRow {
  registrationId: string;
  registrationCode: string;
  status: "CONFIRMED" | "CANCELLED";
  confirmedAt: string;
  eventId: string;
  eventTitle: string;
  profileId: string;
  name: string;
  email: string;
  institution: string | null;
  department: string | null;
  year: string | null;
  checkedInAt: string | null;
}

export function ParticipantsTable({
  events,
  rows,
  selectedEventId,
  selectedAttendance,
}: {
  events: Array<{ id: string; title: string }>;
  rows: ParticipantRow[];
  selectedEventId: string;
  selectedAttendance: string;
}) {
  const router = useRouter();
  const [editingRow, setEditingRow] = useState<ParticipantRow | null>(null);
  const [editState, editAction, editPending] = useActionState(
    adminCorrectParticipantAction,
    null
  );
  const [cancelMsg, setCancelMsg] = useState<string | null>(null);

  function updateFilter(nextEventId: string, nextAtt: string) {
    const params = new URLSearchParams();
    if (nextEventId !== "ALL") params.set("eventId", nextEventId);
    if (nextAtt !== "ALL") params.set("attendance", nextAtt);
    const qs = params.toString();
    router.push(qs ? `/admin/participants?${qs}` : "/admin/participants");
  }

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="p-4 rounded-2xl bg-[#132242] border border-[#3B82F6]/25 flex flex-wrap gap-3 items-center justify-between">
        <div className="flex flex-wrap gap-3">
          <select
            value={selectedEventId}
            onChange={(e) => updateFilter(e.target.value, selectedAttendance)}
            className="px-3 py-2 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-xs text-[#F8FAFF] focus:outline-none focus:border-[#FB923C]"
          >
            <option value="ALL">All Activities</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>

          <select
            value={selectedAttendance}
            onChange={(e) => updateFilter(selectedEventId, e.target.value)}
            className="px-3 py-2 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-xs text-[#F8FAFF] focus:outline-none focus:border-[#FB923C]"
          >
            <option value="ALL">All Statuses</option>
            <option value="CHECKED_IN">Checked In</option>
            <option value="NOT_CHECKED_IN">Confirmed (Not Checked In)</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>

        <span className="text-xs text-[#F8FAFF]/65">
          Showing {rows.length} registration{rows.length === 1 ? "" : "s"}
        </span>
      </div>

      {cancelMsg && (
        <div className="p-3 rounded-xl bg-[#132242] border border-[#3B82F6]/30 text-xs text-[#FB923C]">
          {cancelMsg}
        </div>
      )}

      {/* Inline Correction Drawer/Card */}
      {editingRow && (
        <form
          action={editAction}
          className="p-5 rounded-2xl bg-[#132242] border border-[#FB923C]/50 space-y-4"
        >
          <input type="hidden" name="profileId" value={editingRow.profileId} />
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg font-bold text-[#F8FAFF]">
              Correct Participant Details — {editingRow.email}
            </h2>
            <button
              type="button"
              onClick={() => setEditingRow(null)}
              className="text-xs text-[#F8FAFF]/65 hover:text-[#FB923C] cursor-pointer"
            >
              Close
            </button>
          </div>

          {editState?.error && (
            <p className="text-xs text-red-300">{editState.error}</p>
          )}
          {editState?.success && (
            <p className="text-xs text-emerald-300">Participant updated.</p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              name="name"
              required
              defaultValue={editingRow.name}
              placeholder="Full name"
              className="px-3 py-2 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-xs text-[#F8FAFF]"
            />
            <input
              type="text"
              name="institution"
              required
              defaultValue={editingRow.institution || ""}
              placeholder="Institution"
              className="px-3 py-2 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-xs text-[#F8FAFF]"
            />
            <input
              type="text"
              name="department"
              required
              defaultValue={editingRow.department || ""}
              placeholder="Department"
              className="px-3 py-2 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-xs text-[#F8FAFF]"
            />
            <input
              type="text"
              name="year"
              required
              defaultValue={editingRow.year || ""}
              placeholder="Year"
              className="px-3 py-2 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-xs text-[#F8FAFF]"
            />
          </div>

          <button
            type="submit"
            disabled={editPending}
            className="px-5 py-2 rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-[#F8FAFF] border border-[#FB923C]/40 font-bold text-xs cursor-pointer"
          >
            {editPending ? "Saving..." : "Save Correction"}
          </button>
        </form>
      )}

      {/* Roster Table */}
      <div className="p-5 rounded-2xl bg-[#132242] border border-[#3B82F6]/30 overflow-x-auto">
        {rows.length === 0 ? (
          <p className="text-sm text-[#F8FAFF]/65 text-center py-8">
            No matching registrations found.
          </p>
        ) : (
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#3B82F6]/25 text-[#FB923C] uppercase tracking-wider">
                <th className="pb-3 pr-4">Pass Code</th>
                <th className="pb-3 pr-4">Student</th>
                <th className="pb-3 pr-4">Activity</th>
                <th className="pb-3 pr-4">Status / Check-In</th>
                <th className="pb-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#3B82F6]/15">
              {rows.map((r) => (
                <tr key={r.registrationId}>
                  <td className="py-3 pr-4 font-mono text-[#FB923C]">
                    {r.registrationCode}
                  </td>
                  <td className="py-3 pr-4">
                    <strong className="text-[#F8FAFF] block">{r.name}</strong>
                    <span className="text-[#F8FAFF]/60 block">
                      {r.institution || "-"} • {r.department || "-"} ({r.year || "-"})
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-[#F8FAFF]/85">{r.eventTitle}</td>
                  <td className="py-3 pr-4">
                    {r.status === "CANCELLED" ? (
                      <span className="text-red-300">CANCELLED</span>
                    ) : r.checkedInAt ? (
                      <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {formatISTTime(r.checkedInAt)}
                      </span>
                    ) : (
                      <span className="text-[#F8FAFF]/80">Confirmed</span>
                    )}
                  </td>
                  <td className="py-3 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => setEditingRow(r)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#0B162C] border border-[#3B82F6]/30 hover:border-[#FB923C] text-[#F8FAFF] cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" /> Edit
                    </button>
                    {r.status === "CONFIRMED" && !r.checkedInAt && (
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await adminCancelRegistrationAction(
                            r.registrationId
                          );
                          setCancelMsg(
                            res.error || `Cancelled ${r.registrationCode}.`
                          );
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-red-950/60 hover:bg-red-900/60 text-red-300 border border-red-500/30 cursor-pointer"
                      >
                        <XCircle className="w-3 h-3" /> Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
