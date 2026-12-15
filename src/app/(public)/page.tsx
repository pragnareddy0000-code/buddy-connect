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
import { Showcase } from "@/components/buddy/landing/showcase";
import { EventMarquee } from "@/components/buddy/landing/event-marquee";
import { FAQ } from "@/components/buddy/landing/faq";
import { FinalCta } from "@/components/buddy/landing/final-cta";

export const dynamic = "force-dynamic";

const FALLBACK_IMAGES = [
  "/images/culturals/Culturals.jpeg",
  "/images/food-fest/Food-fest.jpeg",
  "/images/sports/Sports.jpeg",
  "/images/creative-media/Creative-media.jpeg",
  "/images/dandiya/Dandiya1.jpg",
  "/images/bathukamma/bathukamma.jpeg",
];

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
    <main className="min-h-screen bg-[#111111] text-[#FFF9EF]">
      {/* Section 1: Hero */}
      <Hero isAdmin={isAdmin} />

      {/* Countdown Banner */}
      <FestivalCountdown targetIso={targetIso} eventDateLabel={eventDateLabel} />

      {/* Section 2: About & Stats (Warm Cream Contrast Band) */}
      <section className="w-full py-24 sm:py-32 px-6 bg-[#FFF9EF] text-[#111111]">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            <div className="lg:col-span-6">
              <p className="text-[11px] font-bold tracking-[0.35em] uppercase text-[#9E1B23] mb-4">
                WHAT IS BUDDY CONNECT 2026?
              </p>

              <h2 className="font-serif text-4xl sm:text-6xl font-bold tracking-tight leading-[1.02] text-[#111111]">
                A FLAGSHIP
                <br />
                <span className="text-[#9E1B23]">CAMPUS</span>
                <br />
                EXPERIENCE
              </h2>

              <div className="w-16 h-[3px] bg-[#D4A72C] my-8" />

              <div className="space-y-6 text-base sm:text-lg text-[#111111]/80 leading-relaxed font-light">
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
              <div className="relative mx-auto max-w-md rounded-2xl overflow-hidden shadow-2xl border-2 border-[#D4A72C]/50 bg-[#111111]">
                <img
                  src="/images/general/aaroh-2k26.jpeg"
                  alt="Buddy Connect 2026 — Sanskrithi School of Engineering"
                  className="w-full h-auto object-cover aspect-[3/4]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent flex flex-col justify-end p-6">
                  <span className="text-[10px] font-bold tracking-[0.3em] text-[#E5BE45] uppercase">
                    SSE FLAGSHIP PROGRAM
                  </span>
                  <span className="font-serif text-2xl font-bold text-[#FFF9EF]">
                    BUDDY CONNECT 2026
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Stat Bar */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 mt-20 pt-12 border-t border-[#111111]/15">
            <div className="border-l-2 border-[#D4A72C] pl-6 py-2">
              <div className="font-serif text-4xl sm:text-5xl font-bold text-[#111111] leading-none mb-2">
                {publishedEvents.length}
              </div>
              <div className="text-[11px] font-bold tracking-[0.22em] text-[#9E1B23] uppercase">
                LIVE ACTIVITIES
              </div>
            </div>

            <div className="border-l-2 border-[#D4A72C] pl-6 py-2">
              <div className="font-serif text-4xl sm:text-5xl font-bold text-[#111111] leading-none mb-2">
                {scheduleItems.length}
              </div>
              <div className="text-[11px] font-bold tracking-[0.22em] text-[#9E1B23] uppercase">
                SCHEDULED SESSIONS
              </div>
            </div>

            <div className="border-l-2 border-[#D4A72C] pl-6 py-2">
              <div className="font-serif text-4xl sm:text-5xl font-bold text-[#111111] leading-none mb-2">
                {uniqueCoordinators.length}
              </div>
              <div className="text-[11px] font-bold tracking-[0.22em] text-[#9E1B23] uppercase">
                STUDENT COORDINATORS
              </div>
            </div>

            <div className="border-l-2 border-[#D4A72C] pl-6 py-2">
              <div className="font-serif text-4xl sm:text-5xl font-bold text-[#111111] leading-none mb-2">
                FREE
              </div>
              <div className="text-[11px] font-bold tracking-[0.22em] text-[#9E1B23] uppercase">
                OPEN REGISTRATION
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Showcase */}
      <Showcase />

      {/* Section 4: Event Marquee Banner */}
      <EventMarquee />

      {/* Section 5: Live Published Activities */}
      <section
        id="activities"
        className="w-full py-24 sm:py-32 px-6 bg-[#FFF9EF] text-[#111111]"
      >
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
            <div>
              <p className="text-[11px] font-bold tracking-[0.35em] uppercase text-[#9E1B23] mb-3">
                PROGRAM LINEUP
              </p>
              <h2 className="font-serif text-4xl sm:text-6xl font-bold tracking-tight leading-none text-[#111111]">
                PUBLISHED
                <br />
                <span className="text-[#9E1B23]">ACTIVITIES</span>
              </h2>
            </div>

            <Link
              href="/events"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#111111] text-[#FFF9EF] text-xs font-bold tracking-widest uppercase hover:bg-[#9E1B23] transition-colors shrink-0"
            >
              View All Activities <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {publishedEvents.length === 0 ? (
            <div className="rounded-2xl border border-[#111111]/15 bg-white p-12 text-center">
              <p className="font-serif text-2xl font-bold text-[#111111]">
                Activities are being finalized
              </p>
              <p className="text-sm text-[#111111]/65 mt-2">
                Please check back soon or sign in to view your dashboard.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {publishedEvents.map((ev, index) => {
                const firstSchedule = ev.schedules[0];
                const poster =
                  ev.posterUrl || FALLBACK_IMAGES[index % FALLBACK_IMAGES.length];

                return (
                  <div
                    key={ev.id}
                    className="group rounded-2xl overflow-hidden border border-[#111111]/15 bg-white shadow-sm hover:shadow-xl hover:border-[#D4A72C] transition-all flex flex-col"
                  >
                    <Link
                      href={`/events/${ev.slug}`}
                      className="block aspect-[16/10] bg-[#1A1512] relative overflow-hidden"
                    >
                      <img
                        src={poster}
                        alt={ev.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                      <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-[#111111]/85 border border-[#D4A72C]/50 text-[#E5BE45] text-[10px] font-bold tracking-[0.2em] uppercase">
                        0{index + 1} / ACTIVITY
                      </span>
                    </Link>

                    <div className="p-6 flex-1 flex flex-col">
                      <Link href={`/events/${ev.slug}`}>
                        <h3 className="font-serif text-2xl font-bold text-[#111111] group-hover:text-[#9E1B23] transition-colors">
                          {ev.title}
                        </h3>
                      </Link>

                      <p className="text-sm text-[#111111]/70 mt-2 line-clamp-3 flex-1 leading-relaxed">
                        {ev.description}
                      </p>

                      <div className="mt-5 pt-4 border-t border-[#111111]/10 space-y-2 text-xs text-[#111111]/75">
                        <div className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-[#9E1B23] shrink-0" />
                          <span className="truncate">{ev.venue}</span>
                        </div>
                        {firstSchedule && (
                          <div className="flex items-center gap-2">
                            <Calendar className="w-3.5 h-3.5 text-[#9E1B23] shrink-0" />
                            <span>{formatISTDateTime(firstSchedule.startTime)}</span>
                          </div>
                        )}
                        {ev.speakerInfo && (
                          <div className="flex items-center gap-2">
                            <Mic className="w-3.5 h-3.5 text-[#9E1B23] shrink-0" />
                            <span className="truncate">{ev.speakerInfo}</span>
                          </div>
                        )}
                      </div>

                      <div className="mt-5 flex items-center gap-3">
                        <Link
                          href={`/events/${ev.slug}`}
                          className="flex-1 text-center py-2.5 rounded-full border border-[#111111]/25 text-xs font-bold tracking-wider uppercase text-[#111111] hover:border-[#9E1B23] hover:text-[#9E1B23] transition-colors"
                        >
                          Details
                        </Link>
                        {!isAdmin && (
                          <Link
                            href="/register"
                            className="flex-1 text-center py-2.5 rounded-full bg-[#9E1B23] text-[#FFF9EF] text-xs font-bold tracking-wider uppercase hover:bg-[#6E1018] transition-colors"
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
        className="w-full py-24 sm:py-28 px-6 bg-[#1A1512] text-[#FFF9EF] border-t border-[#D4A72C]/25"
      >
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-7">
            <div className="flex items-end justify-between mb-8 gap-4">
              <div>
                <p className="text-[11px] font-bold tracking-[0.35em] uppercase text-[#E5BE45] mb-3">
                  RUNNING ORDER
                </p>
                <h2 className="font-serif text-4xl sm:text-5xl font-bold text-[#FFF9EF]">
                  EVENT <span className="text-[#E5BE45]">SCHEDULE</span>
                </h2>
              </div>
              <Link
                href="/schedule"
                className="text-xs font-bold tracking-widest uppercase text-[#E5BE45] hover:underline shrink-0"
              >
                Full Schedule →
              </Link>
            </div>

            {scheduleItems.length === 0 ? (
              <div className="rounded-2xl border border-[#D4A72C]/25 bg-[#111111] p-8 text-sm text-[#FFF9EF]/70">
                Session timings will be published shortly.
              </div>
            ) : (
              <div className="space-y-4">
                {scheduleItems.slice(0, 6).map((item) => (
                  <Link
                    key={item.id}
                    href={`/events/${item.eventSlug}`}
                    className="block rounded-2xl border border-[#D4A72C]/25 bg-[#111111] p-5 hover:border-[#E5BE45] transition-colors"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold tracking-wider uppercase text-[#E5BE45]">
                        {formatISTTime(item.startTime)} — {formatISTTime(item.endTime)}
                      </span>
                      {item.sessionLabel && (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#9E1B23]/30 border border-[#9E1B23] text-[#FFF9EF] text-[10px] font-bold uppercase tracking-wider">
                          {item.sessionLabel}
                        </span>
                      )}
                    </div>
                    <h3 className="font-serif text-xl font-bold text-[#FFF9EF] mt-1.5">
                      {item.eventTitle}
                    </h3>
                    <p className="text-xs text-[#FFF9EF]/65 mt-1 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#E5BE45]" />
                      {item.venue}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[#D4A72C]/35 bg-[#111111] p-8 space-y-5">
              <div className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.3em] uppercase text-[#E5BE45]">
                <Compass className="w-4 h-4" />
                CAMPUS &amp; DIRECTIONS
              </div>
              <h3 className="font-serif text-3xl font-bold text-[#FFF9EF]">
                {settings?.campusName ?? "Sanskrithi School of Engineering"}
              </h3>
              <p className="text-sm text-[#FFF9EF]/75 leading-relaxed">
                {settings?.campusAddress ??
                  "Beedupalli Knowledge Park, Puttaparthi, Sri Sathya Sai District, Andhra Pradesh 515134"}
              </p>
              {settings?.campusDirections && (
                <div className="pt-4 border-t border-[#D4A72C]/20">
                  <p className="text-[11px] font-bold tracking-widest uppercase text-[#E5BE45] mb-2">
                    How to Reach the Venue
                  </p>
                  <p className="text-sm text-[#FFF9EF]/70 leading-relaxed">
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
        className="w-full py-24 sm:py-32 px-6 bg-[#111111] text-[#FFF9EF]"
      >
        <div className="max-w-5xl mx-auto">
          <div className="mb-12">
            <p className="text-[11px] font-bold tracking-[0.35em] uppercase text-[#E5BE45] mb-3">
              STUDENT LEADERSHIP
            </p>
            <h2 className="font-serif text-4xl sm:text-6xl font-bold tracking-tight leading-none text-[#FFF9EF]">
              PROGRAM
              <br />
              <span className="text-[#E5BE45]">COORDINATORS</span>
            </h2>
          </div>

          {uniqueCoordinators.length === 0 ? (
            <div className="rounded-2xl border border-[#D4A72C]/25 bg-[#1A1512] p-8 text-sm text-[#FFF9EF]/70 flex items-center gap-3">
              <Users className="w-5 h-5 text-[#E5BE45]" />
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
                  className="bg-[#1A1512] border border-[#D4A72C]/30 rounded-2xl p-6 hover:border-[#E5BE45] transition-colors"
                >
                  <div className="text-[10px] font-bold tracking-[0.28em] text-[#E5BE45] uppercase mb-2">
                    {coord.department}
                  </div>
                  <h3 className="font-serif text-2xl font-bold text-[#FFF9EF]">
                    {coord.name}
                  </h3>
                  <p className="text-xs text-[#FFF9EF]/65 mt-2">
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
