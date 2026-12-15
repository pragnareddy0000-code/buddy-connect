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
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-28 pb-16 space-y-8">
      <div className="border-b border-[#D4A72C]/25 pb-6">
        <span className="text-xs font-bold uppercase tracking-[0.25em] text-[#E5BE45]">
          Optional Game Outcomes
        </span>
        <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#FFF9EF] mt-1">
          Fun Activities Results
        </h1>
      </div>

      {approvedResults.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[#1A1512] border border-[#D4A72C]/25 text-center text-sm text-[#FFF9EF]/65">
          No approved game results have been published yet.
        </div>
      ) : (
        <div className="space-y-3">
          {approvedResults.map((r) => (
            <div
              key={r.id}
              className="p-5 rounded-2xl bg-[#1A1512] border border-[#D4A72C]/25 flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-[#9E1B23]/25 border border-[#D4A72C]/40 text-[#E5BE45] flex items-center justify-center font-bold">
                  <Trophy className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs text-[#E5BE45] font-semibold block">
                    {r.eventTitle} • Position #{r.position}
                  </span>
                  <strong className="text-[#FFF9EF] font-serif text-xl">
                    {r.teamOrLabel || "Participant"}
                  </strong>
                  {r.remarks && (
                    <p className="text-xs text-[#FFF9EF]/65">{r.remarks}</p>
                  )}
                </div>
              </div>
              {r.score && (
                <span className="px-3 py-1 rounded-full bg-[#111111] border border-[#D4A72C]/30 text-xs font-mono text-[#E5BE45]">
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
