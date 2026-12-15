"use client";

import { useState, useMemo, useActionState } from "react";
import Link from "next/link";
import {
  submitMultiRegistrationAction,
  type ActivityRegistrationOutcome,
} from "@/actions/registrations";
import { formatISTDateTime, formatISTTime, intervalsOverlap } from "@/lib/date";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  MapPin,
  Clock,
} from "lucide-react";

interface EventOption {
  id: string;
  slug: string;
  title: string;
  venue: string;
  isWindowOpen: boolean;
  schedules: Array<{
    id: string;
    startTime: string;
    endTime: string;
    sessionLabel: string | null;
    venue: string;
  }>;
}

interface ConfirmedSched {
  eventId: string;
  eventTitle: string;
  startTime: string;
  endTime: string;
}

interface MultiRegisterFormProps {
  events: EventOption[];
  confirmedEventIds: string[];
  confirmedSchedules: ConfirmedSched[];
  preselectSlug: string | null;
}

export function MultiRegisterForm({
  events,
  confirmedEventIds,
  confirmedSchedules,
  preselectSlug,
}: MultiRegisterFormProps) {
  const [state, formAction, isPending] = useActionState(
    submitMultiRegistrationAction,
    null
  );

  const preselected = preselectSlug
    ? events.find((e) => e.slug === preselectSlug)?.id
    : undefined;

  const [selectedIds, setSelectedIds] = useState<string[]>(
    preselected ? [preselected] : []
  );

  const confirmedSet = useMemo(
    () => new Set(confirmedEventIds),
    [confirmedEventIds]
  );

  const toggleEvent = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Detect live IST timing conflicts between selected activities & existing confirmed activities
  const conflicts = useMemo(() => {
    const selectedSchedules = events
      .filter((e) => selectedIds.includes(e.id))
      .flatMap((e) =>
        e.schedules.map((s) => ({
          eventId: e.id,
          eventTitle: e.title,
          startTime: s.startTime,
          endTime: s.endTime,
        }))
      );

    const combined = [
      ...selectedSchedules,
      ...confirmedSchedules.filter((c) => !selectedIds.includes(c.eventId)),
    ];

    const pairs: string[] = [];
    for (let i = 0; i < combined.length; i++) {
      for (let j = i + 1; j < combined.length; j++) {
        const a = combined[i];
        const b = combined[j];
        if (a.eventId === b.eventId) continue;
        const involvesSelected =
          selectedIds.includes(a.eventId) || selectedIds.includes(b.eventId);
        if (
          involvesSelected &&
          intervalsOverlap(a.startTime, a.endTime, b.startTime, b.endTime)
        ) {
          pairs.push(`"${a.eventTitle}" overlaps with "${b.eventTitle}"`);
        }
      }
    }
    return Array.from(new Set(pairs));
  }, [events, selectedIds, confirmedSchedules]);

  return (
    <div className="space-y-8">
      {/* Per-Activity Submission Outcomes */}
      {state?.submitted && state.results && (
        <div className="p-6 rounded-2xl bg-[#132242] border border-[#3B82F6]/35 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-2xl font-bold text-[#F8FAFF]">
                Registration Results
              </h2>
              <p className="text-xs text-[#F8FAFF]/65 mt-0.5">
                {state.emailSent
                  ? "Confirmation email sent. Your QR passes are also ready in My Buddy Connect."
                  : "Your passes are confirmed online in My Buddy Connect (confirmation email skipped or unavailable)."}
              </p>
            </div>
            <Link
              href="/dashboard/registrations"
              className="min-h-[44px] px-6 py-2.5 rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-[#F8FAFF] border border-[#FB923C]/40 font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center transition-colors"
            >
              Open My Buddy Connect &amp; QR Passes →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {state.results.map((r: ActivityRegistrationOutcome) => (
              <div
                key={r.eventId}
                className={`p-4 rounded-xl border text-xs space-y-1 ${
                  r.status === "confirmed" || r.status === "already_registered"
                    ? "bg-emerald-950/30 border-emerald-500/40 text-emerald-100"
                    : "bg-amber-950/30 border-amber-500/40 text-amber-100"
                }`}
              >
                <div className="font-bold text-sm text-[#F8FAFF]">{r.eventTitle}</div>
                <div>{r.message}</div>
                {r.registrationCode && (
                  <div className="font-mono text-[#FB923C] pt-1">
                    Pass Code: {r.registrationCode}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <form action={formAction} className="space-y-8">
        {state?.error && (
          <div className="p-4 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{state.error}</span>
          </div>
        )}

        {/* Select Activities */}
        <section className="p-6 rounded-2xl bg-[#132242] border border-[#3B82F6]/30 space-y-4">
          <div>
            <h2 className="font-serif text-2xl font-bold text-[#F8FAFF]">
              Select Activities (Free)
            </h2>
          </div>

          {conflicts.length > 0 && (
            <div className="p-4 rounded-xl bg-amber-950/60 border border-amber-500/40 text-xs text-amber-200 space-y-1">
              <div className="font-bold flex items-center gap-2 text-amber-300">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                Timing conflict detected (IST)
              </div>
              <ul className="list-disc pl-5 space-y-0.5">
                {conflicts.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3">
            {events.map((ev) => {
              const checked = selectedIds.includes(ev.id);
              const alreadyConfirmed = confirmedSet.has(ev.id);
              const isOpen = ev.isWindowOpen;

              return (
                <label
                  key={ev.id}
                  className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-h-[72px] focus-within:ring-2 focus-within:ring-[#3B82F6]/50 ${
                    checked
                      ? "bg-[#EA580C]/20 border-[#FB923C]"
                      : "bg-[#0B162C] border-[#3B82F6]/25 hover:border-[#3B82F6]/50"
                  }`}
                >
                  <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                    <input
                      type="checkbox"
                      name="eventIds"
                      value={ev.id}
                      checked={checked}
                      onChange={() => toggleEvent(ev.id)}
                      className="sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={`mt-0.5 sm:mt-0 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        checked
                          ? "bg-[#EA580C] border-[#FB923C] text-[#F8FAFF]"
                          : "bg-[#132242] border-[#3B82F6]/50 text-transparent"
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </span>
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="text-[#F8FAFF] font-serif text-lg leading-snug">{ev.title}</strong>
                        {alreadyConfirmed && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold uppercase">
                            <CheckCircle2 className="w-3 h-3" /> Already Confirmed
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#F8FAFF]/65 flex flex-wrap gap-x-4 gap-y-1.5">
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#FB923C] shrink-0" />
                          <span>{ev.venue}</span>
                        </span>
                        {ev.schedules[0] && (
                          <span className="inline-flex items-center gap-1.5 text-[#FB923C]">
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {formatISTDateTime(ev.schedules[0].startTime)} –{" "}
                              {formatISTTime(ev.schedules[0].endTime)}
                            </span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="text-xs shrink-0 sm:text-right pl-8 sm:pl-0">
                    {!isOpen ? (
                      <span className="px-2.5 py-1 rounded-full bg-[#192D56] border border-[#3B82F6]/20 text-[#F8FAFF]/60 font-semibold">
                        Window Closed
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full bg-emerald-950/60 text-emerald-300 border border-emerald-500/30 font-semibold">
                        Registration Open
                      </span>
                    )}
                  </div>
                </label>
              );
            })}
          </div>
        </section>

        <button
          type="submit"
          disabled={isPending || selectedIds.length === 0 || conflicts.length > 0}
          className="w-full min-h-[52px] py-3.5 px-6 rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-[#F8FAFF] border border-[#FB923C]/40 font-bold text-sm uppercase tracking-widest cursor-pointer disabled:bg-[#192D56] disabled:text-[#F8FAFF]/45 disabled:border-[#3B82F6]/25 disabled:cursor-not-allowed transition-colors"
        >
          {isPending
            ? "Confirming Registration..."
            : `Confirm Free Registration (${selectedIds.length} selected)`}
        </button>
      </form>
    </div>
  );
}
