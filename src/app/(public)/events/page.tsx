import Link from "next/link";
import Image from "next/image";
import { getPublishedEventsWithDetails } from "@/db/queries/events";
import { formatISTDateTime } from "@/lib/date";
import { MapPin, Clock, Users, Accessibility, ArrowRight } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function EventsPage() {
  const events = await getPublishedEventsWithDetails();

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-28 pb-16 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#D4A72C]/25 pb-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.25em] text-[#E5BE45]">
            Buddy Connect 2026
          </span>
          <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#FFF9EF] mt-1">
            Activities &amp; Sessions
          </h1>
        </div>

        <Link
          href="/register"
          className="min-h-[48px] px-6 py-3 rounded-full bg-[#9E1B23] hover:bg-[#6E1018] text-[#FFF9EF] border border-[#E5BE45]/40 font-bold text-xs uppercase tracking-widest inline-flex items-center justify-center gap-2 shrink-0 transition-colors"
        >
          Register free <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {events.length === 0 ? (
        <div className="rounded-2xl border border-[#D4A72C]/25 bg-[#1A1512] p-10 text-center text-[#FFF9EF]/65 text-sm">
          No activities are published yet. Please check back soon.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {events.map((ev) => {
            const firstSlot = ev.schedules[0];
            return (
              <div
                key={ev.id}
                className="rounded-2xl border border-[#D4A72C]/25 bg-[#1A1512] overflow-hidden flex flex-col justify-between hover:border-[#E5BE45] transition-colors"
              >
                <div className="relative h-52 bg-[#111111]">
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
                    <div className="absolute inset-0 bg-gradient-to-br from-[#9E1B23]/40 via-[#1A1512] to-[#111111]" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#111111] via-[#111111]/60 to-transparent" />
                  <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-3">
                    <h2 className="font-serif text-2xl font-bold text-[#FFF9EF]">
                      {ev.title}
                    </h2>
                  </div>
                </div>

                <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-3">
                    <p className="text-sm text-[#FFF9EF]/80">{ev.description}</p>
                    <div className="space-y-1.5 text-xs text-[#FFF9EF]/65">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-[#E5BE45] shrink-0" />
                        <span>{ev.venue}</span>
                      </div>
                      {firstSlot && (
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-[#E5BE45] shrink-0" />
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
                        <Users className="w-4 h-4 text-[#E5BE45] shrink-0" />
                        <span>
                          {ev.coordinators.map((c) => c.name).join(", ") || "Coordinators TBA"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3 pt-2">
                    <Link
                      href={`/events/${ev.slug}`}
                      className="flex-1 min-h-[44px] inline-flex items-center justify-center rounded-full bg-[#111111] border border-[#D4A72C]/30 hover:border-[#E5BE45] text-[#FFF9EF] text-xs font-semibold uppercase tracking-wider transition-colors"
                    >
                      View details
                    </Link>
                    <Link
                      href={`/register?activity=${encodeURIComponent(ev.slug)}`}
                      className="min-h-[44px] px-5 inline-flex items-center justify-center rounded-full bg-[#9E1B23] hover:bg-[#6E1018] text-[#FFF9EF] border border-[#E5BE45]/40 text-xs font-bold uppercase tracking-wider transition-colors"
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
