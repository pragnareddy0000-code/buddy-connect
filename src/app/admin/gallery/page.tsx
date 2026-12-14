import { db } from "@/db";
import { media, achievements, results, events } from "@/db/schema";
import { asc, desc, eq } from "drizzle-orm";
import { ModerationClient } from "./moderation-client";

export const dynamic = "force-dynamic";

export default async function AdminGalleryPage() {
  const [allEvents, mediaRows, achievementRows, resultRows] = await Promise.all([
    db.select({ id: events.id, title: events.title }).from(events).orderBy(asc(events.sortOrder)),
    db
      .select({
        id: media.id,
        eventId: media.eventId,
        eventTitle: events.title,
        title: media.title,
        mediaType: media.mediaType,
        consentConfirmed: media.consentConfirmed,
        status: media.status,
      })
      .from(media)
      .innerJoin(events, eq(media.eventId, events.id))
      .orderBy(desc(media.createdAt)),
    db
      .select({
        id: achievements.id,
        studentName: achievements.studentName,
        title: achievements.title,
        description: achievements.description,
        consentConfirmed: achievements.consentConfirmed,
        status: achievements.status,
      })
      .from(achievements)
      .orderBy(desc(achievements.createdAt)),
    db
      .select({
        id: results.id,
        eventTitle: events.title,
        teamOrLabel: results.teamOrLabel,
        position: results.position,
        score: results.score,
        status: results.status,
      })
      .from(results)
      .innerJoin(events, eq(results.eventId, events.id))
      .orderBy(desc(results.createdAt)),
  ]);

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-800 pb-6">
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-sky-400">
          Publication Gate
        </span>
        <h1 className="font-serif text-3xl font-bold text-white mt-1">
          Gallery, Achievements &amp; Game Results
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Unpublished uploads remain private until an administrator verifies consent and approves publication.
        </p>
      </div>

      <ModerationClient
        events={allEvents}
        mediaItems={mediaRows}
        achievements={achievementRows}
        results={resultRows}
      />
    </div>
  );
}
