import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  Compass,
  MapPin,
  Mic,
  Users,
} from "lucide-react";
import {
  getProgramSettings,
  getPublicSchedule,
  getPublishedEventsWithDetails,
} from "@/db/queries/events";
import { getSession } from "@/lib/auth/session";
import { formatISTDateTime, formatISTTime } from "@/lib/date";
import { Hero } from "@/components/buddy/landing/hero";
import { FestivalCountdown } from "@/components/buddy/landing/countdown";
import { FAQ } from "@/components/buddy/landing/faq";
import { FinalCta } from "@/components/buddy/landing/final-cta";
import { getHomepageEventPoster } from "@/lib/event-posters";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [publishedEvents, settings, scheduleItems, session] = await Promise.all([
    getPublishedEventsWithDetails(),
    getProgramSettings(),
    getPublicSchedule(),
    getSession(),
  ]);

  const isAdmin = session?.user.role === "ADMIN";

  const earliestSchedule = scheduleItems[0];
  const targetIso = earliestSchedule
    ? new Date(earliestSchedule.startTime).toISOString()
    : "2026-12-28T09:30:00+05:30";
  const eventDateLabel = earliestSchedule
    ? `${formatISTDateTime(earliestSchedule.startTime)} • ${
        settings?.campusName ?? "Sanskrithi School of Engineering"
      }`
    : `BUDDY CONNECT 2026 • ${
        settings?.campusName ?? "Sanskrithi School of Engineering"
      }`;

  // Deduplicate coordinators assigned across published activities
  const coordinatorMap = new Map<
    string,
    {
      name: string;
      department: string;
      events: string[];
    }
  >();

  for (const ev of publishedEvents) {
    for (const coord of ev.coordinators) {
      const key = `${coord.name}::${coord.department ?? ""}`;
      const existing = coordinatorMap.get(key);
      if (existing) {
        if (!existing.events.includes(ev.title)) {
          existing.events.push(ev.title);
        }
      } else {
        coordinatorMap.set(key, {
          name: coord.name,
          department: coord.department ?? "Coordinator",
          events: [ev.title],
        });
      }
    }
  }

  const uniqueCoordinators = Array.from(coordinatorMap.values());

  return (
    <main className="min-h-screen bg-[#0B162C] text-[#F8FAFF] overflow-x-hidden">
      {/* Section 1: Hero */}
      <Hero isAdmin={isAdmin} />

      {/* Countdown Banner */}
      <FestivalCountdown targetIso={targetIso} eventDateLabel={eventDateLabel} />

      {/* Section 2: About & Stats (Warm Cream Contrast Band) */}
      <section className="w-full py-16 sm:py-24 lg:py-28 px-4 sm:px-6 bg-[#F8FAFF] text-[#0B162C]">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-6">
              <p className="text-[11px] font-bold tracking-[0.35em] uppercase text-[#1D4ED8] mb-4">
                WHAT IS BUDDY CONNECT 2026?
              </p>

              <h2 className="font-serif text-4xl sm:text-6xl font-bold tracking-tight leading-[1.02] text-[#0B162C]">
                A FLAGSHIP
                <br />
                <span className="text-[#EA580C]">CAMPUS</span>
                <br />
                EXPERIENCE
              </h2>

              <div className="w-16 h-[3px] bg-[#3B82F6] my-8" />

              <div className="space-y-6 text-base sm:text-lg text-[#0B162C]/80 leading-relaxed font-light">
                <p>
                  Buddy Connect 2026 is Sanskrithi School of Engineering&apos;s
                  student networking and orientation celebration — bringing
                  peers across departments together to break the ice, explore
                  campus, and lead collaborative activities.
                </p>
                <p>
                  With guided campus tours, buddy lunches, interactive team
                  games, international technology sessions, and global career
                  discovery, Buddy Connect turns strangers into lifelong campus
                  friends.
                </p>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="mx-auto max-w-2xl rounded-2xl overflow-hidden shadow-2xl border-2 border-[#3B82F6]/50 bg-[#0B162C]">
                <img
                  src="/images/general/buddy-connect-about.jpg"
                  alt="Buddy Connect 2026 — Sanskrithi School of Engineering"
                  className="w-full h-auto block"
                />
                <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-[#0B162C] border-t border-[#3B82F6]/30 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10px] font-bold tracking-[0.25em] sm:tracking-[0.3em] text-[#FB923C] uppercase">
                    SSE FLAGSHIP PROGRAM
                  </span>
                  <span className="font-serif text-lg sm:text-xl font-bold text-[#F8FAFF]">
                    BUDDY CONNECT 2026
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Stat Bar */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-8 mt-12 sm:mt-20 pt-8 sm:pt-12 border-t border-[#0B162C]/15">
            <div className="border-l-2 border-[#3B82F6] pl-4 sm:pl-6 py-1 sm:py-2">
              <div className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-[#0B162C] leading-none mb-2">
                {publishedEvents.length}
              </div>
              <div className="text-[10px] sm:text-[11px] font-bold tracking-[0.18em] sm:tracking-[0.22em] text-[#EA580C] uppercase">
                LIVE ACTIVITIES
              </div>
            </div>

            <div className="border-l-2 border-[#3B82F6] pl-4 sm:pl-6 py-1 sm:py-2">
              <div className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-[#0B162C] leading-none mb-2">
                {scheduleItems.length}
              </div>
              <div className="text-[10px] sm:text-[11px] font-bold tracking-[0.18em] sm:tracking-[0.22em] text-[#EA580C] uppercase">
                SCHEDULED SESSIONS
              </div>
            </div>

            <div className="border-l-2 border-[#3B82F6] pl-4 sm:pl-6 py-1 sm:py-2">
              <div className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-[#0B162C] leading-none mb-2">
                {uniqueCoordinators.length}
              </div>
              <div className="text-[10px] sm:text-[11px] font-bold tracking-[0.18em] sm:tracking-[0.22em] text-[#EA580C] uppercase">
                STUDENT COORDINATORS
              </div>
            </div>

            <div className="border-l-2 border-[#3B82F6] pl-4 sm:pl-6 py-1 sm:py-2">
              <div className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-[#0B162C] leading-none mb-2">
                FREE
              </div>
              <div className="text-[10px] sm:text-[11px] font-bold tracking-[0.18em] sm:tracking-[0.22em] text-[#EA580C] uppercase">
                OPEN REGISTRATION
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Published Activities */}
      <section
        id="activities"
        className="w-full py-16 sm:py-24 lg:py-28 px-4 sm:px-6 bg-[#F8FAFF] text-[#0B162C] border-t border-[#0B162C]/15"
      >
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
            <div>
              <p className="text-[11px] font-bold tracking-[0.35em] uppercase text-[#1D4ED8] mb-3">
                PROGRAM LINEUP
              </p>
              <h2 className="font-serif text-4xl sm:text-6xl font-bold tracking-tight leading-none text-[#0B162C]">
                PUBLISHED
                <br />
                <span className="text-[#EA580C]">ACTIVITIES</span>
              </h2>
            </div>

            <Link
              href="/events"
              className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#0B162C] text-[#F8FAFF] text-xs font-bold tracking-widest uppercase hover:bg-[#EA580C] transition-colors shrink-0"
            >
              View All Activities <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {publishedEvents.length === 0 ? (
            <div className="rounded-2xl border border-[#0B162C]/15 bg-white p-12 text-center">
              <p className="font-serif text-2xl font-bold text-[#0B162C]">
                Activities are being finalized
              </p>
              <p className="text-sm text-[#0B162C]/65 mt-2">
                Please check back soon or sign in to view your dashboard.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {publishedEvents.map((ev, index) => {
                const firstSchedule = ev.schedules[0];
                const poster = getHomepageEventPoster(
                  ev.slug,
                  ev.posterUrl,
                  index
                );

                return (
                  <div
                    key={ev.id}
                    className="group rounded-2xl overflow-hidden border border-[#0B162C]/15 bg-white shadow-sm hover:shadow-xl hover:border-[#2563EB] transition-all flex flex-col"
                  >
                    <Link
                      href={`/events/${ev.slug}`}
                      className="block aspect-[16/10] bg-[#132242] relative overflow-hidden"
                    >
                      <img
                        src={poster}
                        alt={ev.title}
                        className="w-full h-full object-cover object-[center_20%] group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                      <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-[#0B162C]/85 border border-[#3B82F6]/50 text-[#FB923C] text-[10px] font-bold tracking-[0.2em] uppercase">
                        0{index + 1} / ACTIVITY
                      </span>
                    </Link>

                    <div className="p-6 flex-1 flex flex-col">
                      <Link href={`/events/${ev.slug}`}>
                        <h3 className="font-serif text-2xl font-bold text-[#0B162C] group-hover:text-[#EA580C] transition-colors">
                          {ev.title}
                        </h3>
                      </Link>

                      <p className="text-sm text-[#0B162C]/70 mt-2 line-clamp-3 flex-1 leading-relaxed">
                        {ev.description}
                      </p>

                      <div className="mt-5 pt-4 border-t border-[#0B162C]/10 space-y-2 text-xs text-[#0B162C]/75">
                        <div className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                          <span className="truncate">{ev.venue}</span>
                        </div>
                        {firstSchedule && (
                          <div className="flex items-center gap-2">
                            <Calendar className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                            <span>{formatISTDateTime(firstSchedule.startTime)}</span>
                          </div>
                        )}
                        {ev.speakerInfo && (
                          <div className="flex items-center gap-2">
                            <Mic className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                            <span className="truncate">{ev.speakerInfo}</span>
                          </div>
                        )}
                      </div>

                      <div className="mt-5 flex items-center gap-3">
                        <Link
                          href={`/events/${ev.slug}`}
                          className="flex-1 text-center py-2.5 rounded-full border border-[#0B162C]/25 text-xs font-bold tracking-wider uppercase text-[#0B162C] hover:border-[#2563EB] hover:text-[#2563EB] transition-colors"
                        >
                          Details
                        </Link>
                        {!isAdmin && (
                          <Link
                            href="/register"
                            className="flex-1 text-center py-2.5 rounded-full bg-[#EA580C] text-[#F8FAFF] text-xs font-bold tracking-wider uppercase hover:bg-[#C2410C] transition-colors"
                          >
                            Register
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
      </section>

      {/* Section 6: Schedule & Venue Directions */}
      <section
        id="schedule"
        className="w-full py-16 sm:py-24 lg:py-28 px-4 sm:px-6 bg-[#132242] text-[#F8FAFF] border-t border-[#3B82F6]/25"
      >
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div className="lg:col-span-7">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-6 sm:mb-8 gap-3 sm:gap-4">
              <div>
                <p className="text-[11px] font-bold tracking-[0.35em] uppercase text-[#60A5FA] mb-3">
                  RUNNING ORDER
                </p>
                <h2 className="font-serif text-3xl sm:text-5xl font-bold text-[#F8FAFF]">
                  EVENT <span className="text-[#FB923C]">SCHEDULE</span>
                </h2>
              </div>
              <Link
                href="/schedule"
                className="text-xs font-bold tracking-widest uppercase text-[#FB923C] hover:underline shrink-0"
              >
                Full Schedule →
              </Link>
            </div>

            {scheduleItems.length === 0 ? (
              <div className="rounded-2xl border border-[#3B82F6]/25 bg-[#0B162C] p-8 text-sm text-[#F8FAFF]/70">
                Session timings will be published shortly.
              </div>
            ) : (
              <div className="space-y-4">
                {scheduleItems.slice(0, 6).map((item) => (
                  <Link
                    key={item.id}
                    href={`/events/${item.eventSlug}`}
                    className="block rounded-2xl border border-[#3B82F6]/25 bg-[#0B162C] p-5 hover:border-[#FB923C] transition-colors"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold tracking-wider uppercase text-[#FB923C]">
                        {formatISTTime(item.startTime)} — {formatISTTime(item.endTime)}
                      </span>
                      {item.sessionLabel && (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#2563EB]/25 border border-[#3B82F6] text-[#93C5FD] text-[10px] font-bold uppercase tracking-wider">
                          {item.sessionLabel}
                        </span>
                      )}
                    </div>
                    <h3 className="font-serif text-xl font-bold text-[#F8FAFF] mt-1.5">
                      {item.eventTitle}
                    </h3>
                    <p className="text-xs text-[#F8FAFF]/65 mt-1 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#FB923C]" />
                      {item.venue}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[#3B82F6]/35 bg-[#0B162C] p-6 sm:p-8 space-y-4 sm:space-y-5">
              <div className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.3em] uppercase text-[#60A5FA]">
                <Compass className="w-4 h-4" />
                CAMPUS &amp; DIRECTIONS
              </div>
              <h3 className="font-serif text-2xl sm:text-3xl font-bold text-[#F8FAFF]">
                {settings?.campusName ?? "Sanskrithi School of Engineering"}
              </h3>
              <p className="text-sm text-[#F8FAFF]/75 leading-relaxed">
                {settings?.campusAddress ??
                  "Beedupalli Knowledge Park, Puttaparthi, Sri Sathya Sai District, Andhra Pradesh 515134"}
              </p>
              {settings?.campusDirections && (
                <div className="pt-4 border-t border-[#3B82F6]/20">
                  <p className="text-[11px] font-bold tracking-widest uppercase text-[#FB923C] mb-2">
                    How to Reach the Venue
                  </p>
                  <p className="text-sm text-[#F8FAFF]/70 leading-relaxed">
                    {settings.campusDirections}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Section 7: Coordinators & FAQ */}
      <section
        id="coordinators"
        className="w-full py-16 sm:py-24 lg:py-28 px-4 sm:px-6 bg-[#0B162C] text-[#F8FAFF]"
      >
        <div className="max-w-7xl mx-auto">
          <div className="mb-12">
            <p className="text-[11px] font-bold tracking-[0.35em] uppercase text-[#60A5FA] mb-3">
              STUDENT LEADERSHIP
            </p>
            <h2 className="font-serif text-4xl sm:text-6xl font-bold tracking-tight leading-none text-[#F8FAFF]">
              PROGRAM
              <br />
              <span className="text-[#FB923C]">COORDINATORS</span>
            </h2>
          </div>

          {uniqueCoordinators.length === 0 ? (
            <div className="rounded-2xl border border-[#3B82F6]/25 bg-[#132242] p-8 text-sm text-[#F8FAFF]/70 flex items-center gap-3">
              <Users className="w-5 h-5 text-[#FB923C]" />
              <span>
                Student coordinators are assigned per activity and listed once
                confirmed.
              </span>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {uniqueCoordinators.slice(0, 6).map((coord) => (
                <div
                  key={coord.name}
                  className="bg-[#132242] border border-[#3B82F6]/30 rounded-2xl p-6 hover:border-[#FB923C] transition-colors"
                >
                  <div className="text-[10px] font-bold tracking-[0.28em] text-[#60A5FA] uppercase mb-2">
                    {coord.department}
                  </div>
                  <h3 className="font-serif text-2xl font-bold text-[#F8FAFF]">
                    {coord.name}
                  </h3>
                  <p className="text-xs text-[#F8FAFF]/65 mt-2">
                    {coord.events.join(" • ")}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* FAQ Accordion */}
          <FAQ />
        </div>
      </section>

      {/* Section 8: Final CTA */}
      <FinalCta isAdmin={isAdmin} />
    </main>
  );
}
