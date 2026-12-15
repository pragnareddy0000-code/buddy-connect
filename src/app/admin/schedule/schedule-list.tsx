"use client";

import { useState } from "react";
import { deleteScheduleAction } from "@/actions/schedules";
import { formatISTDateTime, formatISTTime, intervalsOverlap } from "@/lib/date";
import { Trash2, AlertTriangle } from "lucide-react";

interface SlotItem {
  id: string;
  eventId: string;
  venue: string;
  startTime: Date;
  endTime: Date;
  sessionLabel: string | null;
  eventTitle: string;
  eventStatus: string;
}

export function ScheduleList({ slots }: { slots: SlotItem[] }) {
  const [busyId, setBusyId] = useState<string | null>(null);

  const conflictIds = new Set<string>();
  for (let i = 0; i < slots.length; i++) {
    for (let j = i + 1; j < slots.length; j++) {
      if (
        slots[i].venue.toLowerCase().trim() === slots[j].venue.toLowerCase().trim() &&
        intervalsOverlap(slots[i].startTime, slots[i].endTime, slots[j].startTime, slots[j].endTime)
      ) {
        conflictIds.add(slots[i].id);
        conflictIds.add(slots[j].id);
      }
    }
  }

  return (
    <div className="space-y-3">
      {slots.length === 0 ? (
        <div className="p-8 rounded-2xl bg-[#1A1512] border border-[#D4A72C]/25 text-center text-sm text-[#FFF9EF]/65">
          No schedule slots created yet.
        </div>
      ) : (
        slots.map((slot) => (
          <div
            key={slot.id}
            className="p-4 rounded-2xl bg-[#1A1512] border border-[#D4A72C]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <strong className="text-[#FFF9EF] text-sm">{slot.eventTitle}</strong>
                <span className="text-[10px] px-2 py-0.5 rounded bg-[#111111] border border-[#D4A72C]/25 text-[#FFF9EF]/65">
                  {slot.eventStatus}
                </span>
                {conflictIds.has(slot.id) && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-amber-400 font-semibold">
                    <AlertTriangle className="w-3.5 h-3.5" /> Venue conflict
                  </span>
                )}
              </div>
              <div className="text-xs text-[#FFF9EF]/65">
                {slot.sessionLabel ? `${slot.sessionLabel} • ` : ""}
                {slot.venue}
              </div>
              <div className="text-xs font-medium text-[#E5BE45]">
                {formatISTDateTime(slot.startTime)} – {formatISTTime(slot.endTime)}
              </div>
            </div>

            <button
              type="button"
              disabled={busyId === slot.id}
              onClick={async () => {
                setBusyId(slot.id);
                await deleteScheduleAction(slot.id);
                setBusyId(null);
              }}
              className="p-2.5 rounded-full bg-red-950/50 hover:bg-red-900/60 border border-red-500/30 text-red-300 cursor-pointer self-start sm:self-center"
              aria-label="Delete schedule slot"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))
      )}
    </div>
  );
}
