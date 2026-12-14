import { db } from "@/db";
import { results, events } from "@/db/schema";
import { asc, eq } from "drizzle-orm";
import { Trophy } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function PublicResultsPage() {
  const approvedResults = await db
    .select({
      id: results.id,
      teamOrLabel: results.teamOrLabel,
      position: results.position,
      score: results.score,
      remarks: results.remarks,
      eventTitle: events.title,
    })
    .from(results)
    .innerJoin(events, eq(results.eventId, events.id))
    .where(eq(results.status, "APPROVED"))
    .orderBy(asc(events.sortOrder), asc(results.position));

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="border-b border-slate-800 pb-6">
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-sky-400">
          Optional Game Outcomes
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-white mt-1">
          Fun Activities Results
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Game outcomes are separate from the distance-based random draw.
        </p>
      </div>

      {approvedResults.length === 0 ? (
        <div className="p-10 rounded-2xl bg-slate-900 border border-slate-800 text-center text-sm text-slate-400">
          No approved game results have been published yet.
        </div>
      ) : (
        <div className="space-y-3">
          {approvedResults.map((r) => (
            <div
              key={r.id}
              className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-300 flex items-center justify-center font-bold">
                  <Trophy className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs text-sky-400 font-semibold block">
                    {r.eventTitle} • Position #{r.position}
                  </span>
                  <strong className="text-white text-lg">
                    {r.teamOrLabel || "Participant"}
                  </strong>
                  {r.remarks && (
                    <p className="text-xs text-slate-400">{r.remarks}</p>
                  )}
                </div>
              </div>
              {r.score && (
                <span className="px-3 py-1 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-sky-300">
                  {r.score}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
