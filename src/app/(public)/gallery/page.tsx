import { db } from "@/db";
import { media, achievements, events } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { Award, Image as ImageIcon } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function PublicGalleryPage() {
  const [approvedMedia, approvedAchievements] = await Promise.all([
    db
      .select({
        id: media.id,
        title: media.title,
        mediaType: media.mediaType,
        eventTitle: events.title,
      })
      .from(media)
      .innerJoin(events, eq(media.eventId, events.id))
      .where(eq(media.status, "APPROVED"))
      .orderBy(desc(media.createdAt)),
    db
      .select({
        id: achievements.id,
        studentName: achievements.studentName,
        title: achievements.title,
        description: achievements.description,
        eventTitle: events.title,
      })
      .from(achievements)
      .leftJoin(events, eq(achievements.eventId, events.id))
      .where(eq(achievements.status, "APPROVED"))
      .orderBy(desc(achievements.createdAt)),
  ]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-12">
      <div className="border-b border-slate-800 pb-6">
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-sky-400">
          Consented &amp; Approved
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-white mt-1">
          Gallery &amp; Student Achievements
        </h1>
      </div>

      {/* Media Grid */}
      <section className="space-y-4">
        <h2 className="font-serif text-2xl font-bold text-white flex items-center gap-2">
          <ImageIcon className="w-5 h-5 text-sky-400" /> Event Photos, Videos &amp; Posters
        </h2>
        {approvedMedia.length === 0 ? (
          <div className="p-8 rounded-2xl bg-slate-900 border border-slate-800 text-sm text-slate-400 text-center">
            Approved gallery highlights will appear here after the program.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {approvedMedia.map((m) => (
              <div
                key={m.id}
                className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden"
              >
                {m.mediaType === "VIDEO" ? (
                  <video
                    src={`/api/media/${m.id}`}
                    controls
                    className="w-full h-56 object-cover bg-black"
                  />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`/api/media/${m.id}`}
                    alt={m.title}
                    className="w-full h-56 object-cover bg-slate-950"
                  />
                )}
                <div className="p-4">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
                    {m.eventTitle}
                  </span>
                  <h3 className="text-sm font-bold text-white mt-0.5">{m.title}</h3>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Achievements */}
      <section className="space-y-4">
        <h2 className="font-serif text-2xl font-bold text-white flex items-center gap-2">
          <Award className="w-5 h-5 text-amber-400" /> Student Achievements
        </h2>
        {approvedAchievements.length === 0 ? (
          <div className="p-8 rounded-2xl bg-slate-900 border border-slate-800 text-sm text-slate-400 text-center">
            No student achievements published yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {approvedAchievements.map((a) => (
              <div
                key={a.id}
                className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-1.5"
              >
                <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  {a.studentName}
                  {a.eventTitle ? ` • ${a.eventTitle}` : ""}
                </div>
                <h3 className="font-serif text-xl font-bold text-white">{a.title}</h3>
                <p className="text-sm text-slate-300">{a.description}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
