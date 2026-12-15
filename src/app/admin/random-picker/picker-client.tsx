"use client";

import { useState, useActionState } from "react";
import Link from "next/link";
import {
  addLocalityAction,
  resolveTravelOriginAction,
  createDrawSeriesAction,
  runRandomDrawAction,
  replaceDrawWinnerAction,
} from "@/actions/random-picker";
import { formatISTDateTime } from "@/lib/date";
import type { Locality, TravelOrigin } from "@/db/schema";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Shuffle,
  MonitorPlay,
  RefreshCw,
} from "lucide-react";

interface SeriesPreviewItem {
  id: string;
  title: string;
  scope: "PROGRAM_WIDE" | "EVENT";
  eventTitle: string | null;
  minDistanceKm: number;
  cutoffAt: string;
  checkedInOnly: boolean;
  preview: {
    totalDistinctRegistrants: number;
    eligibleCount: number;
    excluded: {
      unverifiedOrInactive: number;
      notOptedIn: number;
      unresolvedOrAmbiguousOrigin: number;
      belowMinDistance: number;
      afterCutoff: number;
      notCheckedIn: number;
      alreadyWonInSeries: number;
    };
    suspectedDuplicates: Array<{
      participantAName: string;
      participantBName: string;
      reason: string;
    }>;
  };
  draws: Array<{
    id: string;
    runAt: string;
    requestedCount: number;
    eligibleCount: number;
    adminName: string;
    results: Array<{
      id: string;
      selectionOrder: number;
      participantName: string;
      registrationCode: string;
      status: "SELECTED" | "REPLACED";
      replacementReason: string | null;
    }>;
  }>;
}

interface RandomPickerClientProps {
  campusConfirmed: boolean;
  events: Array<{ id: string; title: string }>;
  localities: Locality[];
  origins: Array<
    TravelOrigin & {
      participantName: string;
      participantEmail: string;
      localityName: string | null;
      localityState: string | null;
    }
  >;
  seriesList: SeriesPreviewItem[];
}

export function RandomPickerClient({
  campusConfirmed,
  events,
  localities,
  origins,
  seriesList,
}: RandomPickerClientProps) {
  const [locState, locAction, locPending] = useActionState(addLocalityAction, null);
  const [seriesState, seriesAction, seriesPending] = useActionState(
    createDrawSeriesAction,
    null
  );
  const [drawState, drawAction, drawPending] = useActionState(
    runRandomDrawAction,
    null
  );
  const [replaceState, replaceAction, replacePending] = useActionState(
    replaceDrawWinnerAction,
    null
  );
  const [resolveState, resolveAction, resolvePending] = useActionState(
    resolveTravelOriginAction,
    null
  );

  const [scope, setScope] = useState<"PROGRAM_WIDE" | "EVENT">("PROGRAM_WIDE");
  const [requestIds, setRequestIds] = useState<Record<string, string>>(() =>
    Object.fromEntries(seriesList.map((s) => [s.id, crypto.randomUUID()]))
  );
  const [replacingId, setReplacingId] = useState<string | null>(null);

  const unresolvedOrigins = origins.filter((o) => o.reviewStatus !== "VERIFIED");

  return (
    <div className="space-y-8">
      {!campusConfirmed && (
        <div className="p-4 rounded-2xl bg-amber-950/60 border border-amber-500/40 text-xs text-amber-100 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
            <span>
              Confirm campus coordinates in Program Settings before creating or running a draw series.
            </span>
          </div>
          <Link href="/admin/settings" className="font-bold text-amber-300 underline shrink-0">
            Open Settings
          </Link>
        </div>
      )}

      {/* 1. Configure New Draw Series */}
      <form
        action={seriesAction}
        className="p-6 rounded-2xl bg-[#132242] border border-[#3B82F6]/30 space-y-4"
      >
        <h2 className="font-serif text-xl font-bold text-[#F8FAFF]">
          1. Configure Draw Series
        </h2>

        {seriesState?.error && (
          <div className="p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{seriesState.error}</span>
          </div>
        )}
        {seriesState?.success && (
          <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-xs text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{seriesState.message}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-[#FB923C] block mb-1.5">
              Series Title *
            </label>
            <input
              type="text"
              name="title"
              required
              placeholder="e.g. Distant Travellers Main Draw"
              className="w-full px-3 py-2.5 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-sm text-[#F8FAFF] focus:outline-none focus:border-[#FB923C]"
            />
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-[#FB923C] block mb-1.5">
              Scope *
            </label>
            <select
              name="scope"
              value={scope}
              onChange={(e) => setScope(e.target.value as "PROGRAM_WIDE" | "EVENT")}
              className="w-full px-3 py-2.5 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-sm text-[#F8FAFF] focus:outline-none focus:border-[#FB923C]"
            >
              <option value="PROGRAM_WIDE">Program-Wide (deduplicated)</option>
              <option value="EVENT">Single Activity</option>
            </select>
          </div>

          {scope === "EVENT" && (
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-[#FB923C] block mb-1.5">
                Activity *
              </label>
              <select
                name="eventId"
                required
                className="w-full px-3 py-2.5 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-sm text-[#F8FAFF] focus:outline-none focus:border-[#FB923C]"
              >
                <option value="">Select activity</option>
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-[#FB923C] block mb-1.5">
              Min Straight-Line Distance (km, inclusive) *
            </label>
            <input
              type="number"
              step="any"
              min="0"
              name="minDistanceKm"
              required
              defaultValue="100"
              className="w-full px-3 py-2.5 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-sm text-[#F8FAFF] focus:outline-none focus:border-[#FB923C]"
            />
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-[#FB923C] block mb-1.5">
              Entry Cutoff (IST) *
            </label>
            <input
              type="datetime-local"
              name="cutoffAt"
              required
              className="w-full px-3 py-2.5 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-sm text-[#F8FAFF] focus:outline-none focus:border-[#FB923C]"
            />
          </div>

          <div className="flex items-end">
            <label className="flex items-center gap-2 text-xs text-[#F8FAFF]/80 p-2.5 rounded-xl bg-[#0B162C] border border-[#3B82F6]/25 w-full cursor-pointer">
              <input type="checkbox" name="checkedInOnly" className="accent-[#FB923C]" />
              Checked-in students only (stage draw)
            </label>
          </div>
        </div>

        <button
          type="submit"
          disabled={seriesPending || !campusConfirmed}
          className="min-h-[42px] px-5 py-2 rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-[#F8FAFF] border border-[#FB923C]/40 font-bold text-xs uppercase tracking-wider cursor-pointer disabled:opacity-50"
        >
          {seriesPending ? "Creating..." : "Create Draw Series"}
        </button>
      </form>

      {/* 2. Draw Series Preview, Run & Results */}
      {drawState?.error && (
        <div className="p-4 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{drawState.error}</span>
        </div>
      )}
      {drawState?.success && (
        <div className="p-4 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-xs text-emerald-200 flex items-center justify-between gap-2">
          <span>{drawState.message}</span>
          {drawState.drawId && (
            <Link
              href={`/admin/random-picker/reveal/${drawState.drawId}`}
              className="px-3 py-1.5 rounded-full bg-emerald-400 text-[#0B162C] font-bold"
            >
              Open Projector Screen →
            </Link>
          )}
        </div>
      )}

      <div className="space-y-6">
        {seriesList.map((s) => (
          <div
            key={s.id}
            className="p-6 rounded-2xl bg-[#132242] border border-[#3B82F6]/30 space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#3B82F6]/20 pb-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#FB923C]">
                  {s.scope === "PROGRAM_WIDE" ? "Program-Wide" : `Event: ${s.eventTitle}`} • ≥ {s.minDistanceKm} km
                  {s.checkedInOnly ? " • Checked-In Only" : ""}
                </span>
                <h3 className="font-serif text-2xl font-bold text-[#F8FAFF] mt-0.5">
                  {s.title}
                </h3>
                <p className="text-xs text-[#F8FAFF]/60">
                  Cutoff: {formatISTDateTime(s.cutoffAt)}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#0B162C] border border-[#3B82F6]/25 text-right">
                <span className="text-[10px] uppercase font-bold text-[#FB923C] block">
                  Eligible Pool
                </span>
                <strong className="font-serif text-2xl text-emerald-400">
                  {s.preview.eligibleCount}
                </strong>
                <span className="text-[11px] text-[#F8FAFF]/60 block">
                  of {s.preview.totalDistinctRegistrants} distinct registrants
                </span>
              </div>
            </div>

            {/* Exclusion Breakdown */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 text-[11px]">
              <div className="p-2.5 rounded-lg bg-[#0B162C] border border-[#3B82F6]/20">
                <span className="text-[#F8FAFF]/60 block">Unverified</span>
                <strong className="text-[#F8FAFF]">{s.preview.excluded.unverifiedOrInactive}</strong>
              </div>
              <div className="p-2.5 rounded-lg bg-[#0B162C] border border-[#3B82F6]/20">
                <span className="text-[#F8FAFF]/60 block">Not Opted In</span>
                <strong className="text-[#F8FAFF]">{s.preview.excluded.notOptedIn}</strong>
              </div>
              <div className="p-2.5 rounded-lg bg-[#0B162C] border border-[#3B82F6]/20">
                <span className="text-[#F8FAFF]/60 block">Unresolved Origin</span>
                <strong className="text-amber-300">{s.preview.excluded.unresolvedOrAmbiguousOrigin}</strong>
              </div>
              <div className="p-2.5 rounded-lg bg-[#0B162C] border border-[#3B82F6]/20">
                <span className="text-[#F8FAFF]/60 block">&lt; {s.minDistanceKm} km</span>
                <strong className="text-[#F8FAFF]">{s.preview.excluded.belowMinDistance}</strong>
              </div>
              <div className="p-2.5 rounded-lg bg-[#0B162C] border border-[#3B82F6]/20">
                <span className="text-[#F8FAFF]/60 block">After Cutoff</span>
                <strong className="text-[#F8FAFF]">{s.preview.excluded.afterCutoff}</strong>
              </div>
              <div className="p-2.5 rounded-lg bg-[#0B162C] border border-[#3B82F6]/20">
                <span className="text-[#F8FAFF]/60 block">Not Checked In</span>
                <strong className="text-[#F8FAFF]">{s.preview.excluded.notCheckedIn}</strong>
              </div>
              <div className="p-2.5 rounded-lg bg-[#0B162C] border border-[#3B82F6]/20">
                <span className="text-[#F8FAFF]/60 block">Prior Winners</span>
                <strong className="text-[#F8FAFF]">{s.preview.excluded.alreadyWonInSeries}</strong>
              </div>
            </div>

            {s.preview.suspectedDuplicates.length > 0 && (
              <div className="p-3.5 rounded-xl bg-amber-950/40 border border-amber-500/30 text-xs text-amber-200 space-y-1">
                <strong className="block text-amber-300">
                  Private Duplicate Review Notice ({s.preview.suspectedDuplicates.length})
                </strong>
                {s.preview.suspectedDuplicates.map((dup, idx) => (
                  <div key={idx}>
                    {dup.participantAName} &amp; {dup.participantBName} — {dup.reason}
                  </div>
                ))}
              </div>
            )}

            {/* Run Locked Draw Form */}
            <form
              action={drawAction}
              className="flex flex-wrap items-end gap-3 p-4 rounded-xl bg-[#0B162C] border border-[#3B82F6]/25"
            >
              <input type="hidden" name="seriesId" value={s.id} />
              <input
                type="hidden"
                name="requestId"
                value={requestIds[s.id] || ""}
              />
              <div>
                <label className="text-[11px] font-semibold uppercase text-[#FB923C] block mb-1">
                  Selection Count (max {s.preview.eligibleCount})
                </label>
                <input
                  type="number"
                  name="requestedCount"
                  min={1}
                  defaultValue={Math.min(3, Math.max(1, s.preview.eligibleCount))}
                  className="w-40 px-3 py-2 bg-[#132242] border border-[#3B82F6]/30 rounded-xl text-sm text-[#F8FAFF]"
                />
              </div>
              <button
                type="submit"
                disabled={drawPending || s.preview.eligibleCount === 0}
                className="min-h-[42px] px-5 py-2 rounded-full bg-emerald-500 hover:bg-emerald-400 text-[#0B162C] font-bold text-xs uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Shuffle className="w-4 h-4" />
                {drawPending ? "Drawing..." : "Freeze & Run Locked Draw"}
              </button>
              <button
                type="button"
                onClick={() =>
                  setRequestIds((prev) => ({
                    ...prev,
                    [s.id]: crypto.randomUUID(),
                  }))
                }
                className="min-h-[42px] px-3 py-2 rounded-full bg-[#132242] border border-[#3B82F6]/25 hover:border-[#FB923C] text-[#F8FAFF]/80 text-xs inline-flex items-center gap-1 cursor-pointer"
                title="Generate a fresh idempotency request ID for a new draw"
              >
                <RefreshCw className="w-3.5 h-3.5" /> New Request ID
              </button>
            </form>

            {/* Past Draws in Series */}
            {s.draws.length > 0 && (
              <div className="space-y-3 pt-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#FB923C]">
                  Saved Draw Results
                </h4>

                {replaceState?.error && (
                  <p className="text-xs text-red-300">{replaceState.error}</p>
                )}
                {replaceState?.success && (
                  <p className="text-xs text-emerald-300">{replaceState.message}</p>
                )}

                {s.draws.map((d) => (
                  <div
                    key={d.id}
                    className="p-4 rounded-xl bg-[#0B162C] border border-[#3B82F6]/20 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="text-[#F8FAFF]/75">
                        Run at {formatISTDateTime(d.runAt)} by{" "}
                        <strong className="text-[#F8FAFF]">{d.adminName}</strong> • Pool{" "}
                        {d.eligibleCount}
                      </div>
                      <Link
                        href={`/admin/random-picker/reveal/${d.id}`}
                        className="px-3 py-1.5 rounded-full bg-[#EA580C]/25 border border-[#3B82F6]/35 text-[#FB923C] font-semibold inline-flex items-center gap-1.5"
                      >
                        <MonitorPlay className="w-3.5 h-3.5" /> Projector Reveal
                      </Link>
                    </div>

                    <div className="space-y-2">
                      {d.results.map((r) => (
                        <div
                          key={r.id}
                          className="p-3 rounded-lg bg-[#132242] border border-[#3B82F6]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <span className="font-mono text-[#FB923C] mr-2">
                              #{r.selectionOrder} • {r.registrationCode}
                            </span>
                            <strong className="text-[#F8FAFF]">{r.participantName}</strong>
                            {r.status === "REPLACED" && (
                              <span className="ml-2 text-red-300">
                                (Replaced: {r.replacementReason})
                              </span>
                            )}
                            {r.status === "SELECTED" && r.replacementReason && (
                              <span className="ml-2 text-emerald-300">
                                ({r.replacementReason})
                              </span>
                            )}
                          </div>

                          {r.status === "SELECTED" && (
                            <div>
                              {replacingId === r.id ? (
                                <form action={replaceAction} className="flex gap-2">
                                  <input type="hidden" name="resultId" value={r.id} />
                                  <input
                                    type="text"
                                    name="reason"
                                    required
                                    placeholder="Replacement reason"
                                    className="px-2.5 py-1 bg-[#0B162C] border border-[#3B82F6]/30 rounded text-xs text-[#F8FAFF]"
                                  />
                                  <button
                                    type="submit"
                                    disabled={replacePending}
                                    className="px-3 py-1 rounded-full bg-amber-500 text-[#0B162C] font-bold cursor-pointer"
                                  >
                                    Replace
                                  </button>
                                </form>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setReplacingId(r.id)}
                                  className="px-3 py-1 rounded-full bg-[#0B162C] border border-[#3B82F6]/25 hover:border-[#FB923C] text-[#F8FAFF] cursor-pointer"
                                >
                                  Record Replacement
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* 3. Resolve Unresolved / Ambiguous Origins */}
      <div className="p-6 rounded-2xl bg-[#132242] border border-[#3B82F6]/30 space-y-4">
        <h2 className="font-serif text-xl font-bold text-[#F8FAFF]">
          2. Travel Origin Verification ({unresolvedOrigins.length} needing review)
        </h2>
        {resolveState?.error && (
          <p className="text-xs text-red-300">{resolveState.error}</p>
        )}
        {resolveState?.success && (
          <p className="text-xs text-emerald-300">{resolveState.message}</p>
        )}
        {unresolvedOrigins.length === 0 ? (
          <p className="text-xs text-[#F8FAFF]/60">
            All opted-in travel origins are currently resolved.
          </p>
        ) : (
          <div className="space-y-3">
            {unresolvedOrigins.map((o) => (
              <form
                key={o.id}
                action={resolveAction}
                className="p-4 rounded-xl bg-[#0B162C] border border-[#3B82F6]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <input type="hidden" name="originId" value={o.id} />
                <div>
                  <strong className="text-[#F8FAFF] block">
                    {o.participantName} ({o.participantEmail})
                  </strong>
                  <span className="text-amber-300">
                    Submitted: {o.town || "-"}, {o.state || "-"} {o.pinCode || ""} •{" "}
                    {o.reviewStatus}
                  </span>
                </div>
                <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                  <select
                    name="localityId"
                    required
                    className="px-3 py-2 bg-[#132242] border border-[#3B82F6]/30 rounded-xl text-xs text-[#F8FAFF] min-w-0"
                  >
                    <option value="">Select reviewed locality...</option>
                    {localities.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}, {l.state} {l.pinCode ? `(${l.pinCode})` : ""}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    disabled={resolvePending}
                    className="px-4 py-2 rounded-full bg-[#EA580C] text-[#F8FAFF] font-bold cursor-pointer"
                  >
                    Verify
                  </button>
                </div>
              </form>
            ))}
          </div>
        )}
      </div>

      {/* 4. Add Reviewed Locality Centre */}
      <form
        action={locAction}
        className="p-6 rounded-2xl bg-[#132242] border border-[#3B82F6]/30 space-y-4"
      >
        <h2 className="font-serif text-xl font-bold text-[#F8FAFF]">
          3. Add Reviewed Locality Centre ({localities.length} in table)
        </h2>
        {locState?.error && <p className="text-xs text-red-300">{locState.error}</p>}
        {locState?.success && (
          <p className="text-xs text-emerald-300">{locState.message}</p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            type="text"
            name="name"
            required
            placeholder="Locality / Town"
            className="px-3 py-2 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-xs text-[#F8FAFF]"
          />
          <input
            type="text"
            name="state"
            required
            placeholder="State"
            className="px-3 py-2 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-xs text-[#F8FAFF]"
          />
          <input
            type="text"
            name="pinCode"
            placeholder="PIN (6 digits)"
            className="px-3 py-2 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-xs text-[#F8FAFF] font-mono"
          />
          <input
            type="number"
            step="any"
            name="latitude"
            required
            placeholder="Latitude"
            className="px-3 py-2 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-xs text-[#F8FAFF] font-mono"
          />
          <input
            type="number"
            step="any"
            name="longitude"
            required
            placeholder="Longitude"
            className="px-3 py-2 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-xs text-[#F8FAFF] font-mono"
          />
        </div>
        <button
          type="submit"
          disabled={locPending}
          className="px-5 py-2 rounded-full bg-[#0B162C] border border-[#3B82F6]/30 hover:border-[#FB923C] text-[#F8FAFF] font-semibold text-xs cursor-pointer transition-colors"
        >
          {locPending ? "Adding..." : "Add Locality"}
        </button>
      </form>
    </div>
  );
}
