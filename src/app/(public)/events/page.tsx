import Link from "next/link";
import Image from "next/image";
import { getPublishedEventsWithDetails } from "@/db/queries/events";
import { formatISTDateTime } from "@/lib/date";
import { MapPin, Clock, Users, Accessibility, ArrowRight } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function EventsPage() {
  const events = await getPublishedEventsWithDetails();

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-sky-400">
            Buddy Connect 2026
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-white mt-1">
            Activities &amp; Sessions
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Free individual registration. Select one or more activities without timing conflicts.
          </p>
        </div>

        <Link
          href="/register"
          className="min-h-[48px] px-6 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 shrink-0"
        >
          Register free <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {events.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-10 text-center text-slate-400 text-sm">
          No activities are published yet. Please check back soon.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {events.map((ev) => {
            const firstSlot = ev.schedules[0];
            return (
              <div
                key={ev.id}
                className="rounded-2xl border border-slate-800 bg-slate-900 overflow-hidden flex flex-col justify-between"
              >
                <div className="relative h-52 bg-slate-800">
                  {ev.posterUrl ? (
                    <Image
                      src={ev.posterUrl}
                      alt={ev.title}
                      fill
                      unoptimized
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className="object-cover"
                    />
                  ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-sky-900/50 via-slate-900 to-cyan-950" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent" />
                  <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-3">
                    <h2 className="font-serif text-2xl font-bold text-white">
                      {ev.title}
                    </h2>
                    <span className="px-2.5 py-1 rounded-md bg-slate-950/90 border border-white/15 text-xs font-semibold text-sky-300 shrink-0">
                      {ev.remainingSeats} / {ev.capacity} left
                    </span>
                  </div>
                </div>

                <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-3">
                    <p className="text-sm text-slate-300">{ev.description}</p>
                    <div className="space-y-1.5 text-xs text-slate-400">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-sky-400 shrink-0" />
                        <span>{ev.venue}</span>
                      </div>
                      {firstSlot && (
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-sky-400 shrink-0" />
                          <span>{formatISTDateTime(firstSlot.startTime)}</span>
                        </div>
                      )}
                      {ev.accessibilityInfo && (
                        <div className="flex items-start gap-2">
                          <Accessibility className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{ev.accessibilityInfo}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-sky-400 shrink-0" />
                        <span>
                          {ev.coordinators.map((c) => c.name).join(", ") || "Coordinators TBA"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3 pt-2">
                    <Link
                      href={`/events/${ev.slug}`}
                      className="flex-1 min-h-[44px] inline-flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold"
                    >
                      View full details
                    </Link>
                    <Link
                      href={`/register?activity=${encodeURIComponent(ev.slug)}`}
                      className="min-h-[44px] px-5 inline-flex items-center justify-center rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold"
                    >
                      Register free
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
