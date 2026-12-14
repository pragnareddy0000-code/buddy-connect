"use client";

import { useState, useMemo, useActionState } from "react";
import Link from "next/link";
import {
  submitMultiRegistrationAction,
  type ActivityRegistrationOutcome,
} from "@/actions/registrations";
import { formatISTDateTime, formatISTTime, intervalsOverlap } from "@/lib/date";
import type { Profile, TravelOrigin } from "@/db/schema";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  MapPin,
  Clock,
  Info,
} from "lucide-react";

interface EventOption {
  id: string;
  slug: string;
  title: string;
  venue: string;
  capacity: number;
  remainingSeats: number;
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
  user: Profile;
  existingOrigin: (TravelOrigin & { localityName?: string | null }) | null;
  events: EventOption[];
  confirmedEventIds: string[];
  confirmedSchedules: ConfirmedSched[];
  preselectSlug: string | null;
}

export function MultiRegisterForm({
  user,
  existingOrigin,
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
  const [optedInOrigin, setOptedInOrigin] = useState<boolean>(
    existingOrigin?.optedIn ?? false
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
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-700 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-2xl font-bold text-white">
                Registration Results
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {state.emailSent
                  ? "Confirmation email sent. Your QR passes are also ready in My Buddy Connect."
                  : "Your passes are confirmed online in My Buddy Connect (confirmation email skipped or unavailable)."}
              </p>
            </div>
            <Link
              href="/dashboard"
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs inline-flex items-center justify-center"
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
                <div className="font-bold text-sm text-white">{r.eventTitle}</div>
                <div>{r.message}</div>
                {r.registrationCode && (
                  <div className="font-mono text-sky-300 pt-1">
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

        {/* Section A: Student Details */}
        <section className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div>
            <h2 className="font-serif text-xl font-bold text-white">
              1. Your Student Details
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Signed in as {user.email}. Individual registration ensures everyone is counted once.
            </p>
          </div>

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
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 block mb-1.5">
                Institution *
              </label>
              <input
                type="text"
                name="institution"
                required
                defaultValue={user.institution || ""}
                placeholder="Your college or university"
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
                placeholder="e.g. CSE, ECE, MBA"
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
                placeholder="e.g. 1st Year, 2nd Year"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white"
              />
            </div>
          </div>
        </section>

        {/* Section B: Optional Travel Origin for Distance Draw */}
        <section className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-serif text-xl font-bold text-white">
                2. Distance-Based Draw (Optional)
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                You can skip this section and still register for any activity.
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
            <span>
              If you opt in, your trip starting town/state and PIN code are matched only to a reviewed locality centre (never precise home addresses or live GPS) to compute approximate straight-line distance from campus for the distant-traveller random draw. Origin records are deleted after the draw review period.
            </span>
          </div>

          <label className="flex items-center gap-3 p-3 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer min-h-[48px]">
            <input
              type="checkbox"
              name="originOptIn"
              checked={optedInOrigin}
              onChange={(e) => setOptedInOrigin(e.target.checked)}
              className="w-5 h-5 rounded border-slate-600"
            />
            <span className="text-sm font-medium text-white">
              Yes, include me in the optional distant-traveller random draw
            </span>
          </label>

          {optedInOrigin && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 block mb-1.5">
                  Starting Town / City
                </label>
                <input
                  type="text"
                  name="originTown"
                  defaultValue={existingOrigin?.town || ""}
                  placeholder="e.g. Hyderabad"
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white"
                />
              </div>
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 block mb-1.5">
                  State
                </label>
                <input
                  type="text"
                  name="originState"
                  defaultValue={existingOrigin?.state || ""}
                  placeholder="e.g. Telangana"
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white"
                />
              </div>
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 block mb-1.5">
                  6-Digit PIN Code (Optional)
                </label>
                <input
                  type="text"
                  name="originPinCode"
                  pattern="\d{6}"
                  defaultValue={existingOrigin?.pinCode || ""}
                  placeholder="e.g. 500001"
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white font-mono"
                />
              </div>
            </div>
          )}
        </section>

        {/* Section C: Choose Activities */}
        <section className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div>
            <h2 className="font-serif text-xl font-bold text-white">
              3. Select Activities (Free)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Choose one or more published activities. Each selection receives its own confirmation result.
            </p>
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
                  className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-h-[72px] ${
                    checked
                      ? "bg-sky-500/10 border-sky-400"
                      : "bg-slate-950 border-slate-800 hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      name="eventIds"
                      value={ev.id}
                      checked={checked}
                      onChange={() => toggleEvent(ev.id)}
                      className="mt-1 w-5 h-5 rounded border-slate-600 shrink-0"
                    />
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="text-white text-base">{ev.title}</strong>
                        {alreadyConfirmed && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold uppercase">
                            <CheckCircle2 className="w-3 h-3" /> Already Confirmed
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-400 flex flex-wrap gap-3">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-sky-400" />
                          {ev.venue}
                        </span>
                        {ev.schedules[0] && (
                          <span className="inline-flex items-center gap-1 text-sky-300">
                            <Clock className="w-3.5 h-3.5" />
                            {formatISTDateTime(ev.schedules[0].startTime)} –{" "}
                            {formatISTTime(ev.schedules[0].endTime)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="text-xs shrink-0 sm:text-right pl-8 sm:pl-0">
                    {!isOpen ? (
                      <span className="px-2.5 py-1 rounded bg-slate-800 text-slate-300 font-semibold">
                        Window Closed
                      </span>
                    ) : ev.remainingSeats === 0 ? (
                      <span className="px-2.5 py-1 rounded bg-red-950 text-red-300 border border-red-500/30 font-semibold">
                        Full (0 / {ev.capacity})
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded bg-emerald-950/60 text-emerald-300 border border-emerald-500/30 font-semibold">
                        {ev.remainingSeats} / {ev.capacity} seats left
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
          className="w-full min-h-[52px] py-3.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-base cursor-pointer disabled:opacity-50"
        >
          {isPending
            ? "Confirming Seats..."
            : `Confirm Free Registration (${selectedIds.length} selected)`}
        </button>
      </form>
    </div>
  );
}
