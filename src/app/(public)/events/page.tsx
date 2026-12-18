import Link from "next/link";
import Image from "next/image";
import { getPublishedEventsWithDetails } from "@/db/queries/events";
import { REGISTRATIONS_COMING_SOON } from "@/config/site";
import { getEventPoster } from "@/lib/event-posters";
import { MapPin, Clock, Users, Accessibility, ArrowRight } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function EventsPage() {
  const events = await getPublishedEventsWithDetails();

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-28 pb-16 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#3B82F6]/25 pb-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.25em] text-[#FB923C]">
            Buddy Connect 2026
          </span>
          <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#F8FAFF] mt-1">
            Activities &amp; Sessions
          </h1>
        </div>

        {REGISTRATIONS_COMING_SOON ? (
          <span className="min-h-[48px] px-6 py-3 rounded-full bg-[#132242] text-[#FB923C] border border-[#FB923C]/40 font-bold text-xs uppercase tracking-widest inline-flex items-center justify-center shrink-0">
            Registrations Coming Soon
          </span>
        ) : (
          <Link
            href="/register"
            className="min-h-[48px] px-6 py-3 rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-[#F8FAFF] border border-[#FB923C]/40 font-bold text-xs uppercase tracking-widest inline-flex items-center justify-center gap-2 shrink-0 transition-colors"
          >
            Register free <ArrowRight className="w-4 h-4" />
          </Link>
        )}
      </div>

      {events.length === 0 ? (
        <div className="rounded-2xl border border-[#3B82F6]/25 bg-[#132242] p-10 text-center text-[#F8FAFF]/65 text-sm">
          No activities are published yet. Please check back soon.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {events.map((ev) => {
            const poster = getEventPoster(ev.slug, ev.posterUrl);
            return (
              <div
                key={ev.id}
                className="rounded-2xl border border-[#3B82F6]/25 bg-[#132242] overflow-hidden flex flex-col justify-between hover:border-[#FB923C] transition-colors"
              >
                <div className="relative h-52 bg-[#0B162C]">
                  {poster ? (
                    <Image
                      src={poster}
                      alt={ev.title}
                      fill
                      unoptimized
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className="object-cover object-[center_20%]"
                    />
                  ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-[#1D4ED8]/45 via-[#132242] to-[#0B162C]" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B162C] via-[#0B162C]/60 to-transparent" />
                  <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-3">
                    <h2 className="font-serif text-2xl font-bold text-[#F8FAFF]">
                      {ev.title}
                    </h2>
                  </div>
                </div>

                <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-3">
                    <p className="text-sm text-[#F8FAFF]/80">{ev.description}</p>
                    <div className="space-y-1.5 text-xs text-[#F8FAFF]/65">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-[#FB923C] shrink-0" />
                        <span>{ev.venue}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-[#FB923C] shrink-0" />
                        <span>Coming Soon</span>
                      </div>
                      {ev.accessibilityInfo && (
                        <div className="flex items-start gap-2">
                          <Accessibility className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{ev.accessibilityInfo}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-[#FB923C] shrink-0" />
                        <span>
                          {ev.coordinators.map((c) => c.name).join(", ") || "Coordinators TBA"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3 pt-2">
                    <Link
                      href={`/events/${ev.slug}`}
                      className="flex-1 min-h-[44px] inline-flex items-center justify-center rounded-full bg-[#0B162C] border border-[#3B82F6]/30 hover:border-[#FB923C] text-[#F8FAFF] text-xs font-semibold uppercase tracking-wider transition-colors"
                    >
                      View details
                    </Link>
                    {REGISTRATIONS_COMING_SOON ? (
                      <span className="min-h-[44px] px-5 inline-flex items-center justify-center rounded-full bg-[#0B162C] text-[#FB923C] border border-[#FB923C]/40 text-xs font-bold uppercase tracking-wider">
                        Coming Soon
                      </span>
                    ) : (
                      <Link
                        href={`/register?activity=${encodeURIComponent(ev.slug)}`}
                        className="min-h-[44px] px-5 inline-flex items-center justify-center rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-[#F8FAFF] border border-[#FB923C]/40 text-xs font-bold uppercase tracking-wider transition-colors"
                      >
                        Register free
                      </Link>
                    )}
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
