import Link from "next/link";
import Image from "next/image";
import {
  getPublishedEventsWithDetails,
  getProgramSettings,
  getPublicSchedule,
} from "@/db/queries/events";
import { formatISTDateTime, formatISTTime } from "@/lib/date";
import {
  MapPin,
  Clock,
  Users,
  ArrowRight,
  Compass,
  Sparkles,
  CheckCircle2,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [publishedEvents, settings, scheduleItems] = await Promise.all([
    getPublishedEventsWithDetails(),
    getProgramSettings(),
    getPublicSchedule(),
  ]);

  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-800 bg-[radial-gradient(ellipse_at_top,_rgba(14,165,233,0.18),_transparent_60%)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
          <div className="max-w-3xl space-y-6">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/10 border border-sky-400/30 text-sky-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              Free Student Welcome & Global Pathways • IST Schedule
            </span>
            <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-white leading-[1.1]">
              Meet peers, explore campus, and discover global opportunities.
            </h1>
            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
              Join Buddy Connect 2026 for free with any valid email address. Pick the sessions you want, get instant QR passes, and view coordinator contacts and venue directions in one place.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Link
                href="/register"
                className="min-h-[52px] px-7 py-3.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-base inline-flex items-center justify-center gap-2 shadow-lg shadow-sky-500/20 transition-colors"
              >
                Register free
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/schedule"
                className="min-h-[52px] px-6 py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white font-semibold text-base inline-flex items-center justify-center gap-2 transition-colors"
              >
                View schedule (IST)
              </Link>
            </div>

            <div className="flex flex-wrap gap-4 pt-2 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                100% free entry — no fees or payment proofs
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Personal &amp; college emails welcome
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Instant QR seat confirmation
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Five Activities Grid */}
      <section className="max-w-6xl mx-auto w-full px-4 sm:px-6 py-16 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-sky-400">
              Program Line-up
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-white mt-1">
              Buddy Connect Activities
            </h2>
          </div>
          <Link
            href="/events"
            className="text-sm font-semibold text-sky-400 hover:underline inline-flex items-center gap-1.5"
          >
            All activity details <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {publishedEvents.length === 0 ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-8 text-center space-y-3">
            <h3 className="font-serif text-xl font-bold text-white">
              Activities are being finalized
            </h3>
            <p className="text-sm text-slate-400 max-w-xl mx-auto">
              Organizers are confirming venues, IST time slots, and faculty &amp; student coordinators for Student Networking, Campus Tour, International Tech Expert Session, Study Abroad, and Fun Activities.
            </p>
            <Link
              href="/auth/register"
              className="inline-flex items-center justify-center min-h-[48px] px-6 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm"
            >
              Create free account now
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {publishedEvents.map((ev) => {
              const firstSlot = ev.schedules[0];
              return (
                <article
                  key={ev.id}
                  className="group relative rounded-2xl border border-slate-800 bg-slate-900 overflow-hidden flex flex-col justify-between shadow-lg hover:border-sky-500/50 transition-all"
                >
                  <div className="relative h-48 bg-slate-800 overflow-hidden">
                    {ev.posterUrl ? (
                      <Image
                        src={ev.posterUrl}
                        alt={ev.title}
                        fill
                        unoptimized
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="absolute inset-0 bg-gradient-to-br from-sky-900/60 via-slate-900 to-cyan-950" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-black/20" />
                    <div className="absolute bottom-4 left-4 right-4">
                      <span className="inline-block px-2.5 py-1 rounded-md bg-slate-950/85 border border-white/15 text-[11px] font-semibold text-sky-300 mb-2">
                        {ev.remainingSeats > 0
                          ? `${ev.remainingSeats} of ${ev.capacity} seats left`
                          : "Currently full"}
                      </span>
                      <h3 className="font-serif text-2xl font-bold text-white leading-snug">
                        {ev.title}
                      </h3>
                    </div>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-3">
                      <p className="text-sm text-slate-300 line-clamp-3">
                        {ev.description}
                      </p>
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
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4 text-sky-400 shrink-0" />
                          <span>
                            {ev.coordinators.length} coordinator{ev.coordinators.length === 1 ? "" : "s"} assigned
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-2 pt-2">
                      <Link
                        href={`/events/${ev.slug}`}
                        className="flex-1 min-h-[44px] inline-flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold px-4"
                      >
                        Details &amp; Accessibility
                      </Link>
                      <Link
                        href={`/register?activity=${encodeURIComponent(ev.slug)}`}
                        className="min-h-[44px] inline-flex items-center justify-center rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold px-4"
                      >
                        Register free
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Schedule & Venue Directions Band */}
      <section className="border-t border-slate-800 bg-slate-900/40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 grid grid-cols-1 lg:grid-cols-2 gap-10">
          <div className="space-y-4">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-sky-400">
              Schedule (India Standard Time)
            </span>
            <h2 className="font-serif text-3xl font-bold text-white">
              Running Order
            </h2>
            {scheduleItems.length === 0 ? (
              <p className="text-sm text-slate-400">
                Confirmed IST session slots will appear here once activities are published.
              </p>
            ) : (
              <div className="space-y-3">
                {scheduleItems.slice(0, 6).map((slot) => (
                  <div
                    key={slot.id}
                    className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <Link
                        href={`/events/${slot.eventSlug}`}
                        className="font-semibold text-white hover:text-sky-300 text-sm"
                      >
                        {slot.eventTitle}
                      </Link>
                      <div className="text-xs text-slate-400 mt-0.5">
                        {slot.sessionLabel ? `${slot.sessionLabel} • ` : ""}
                        {slot.venue}
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-sky-300 shrink-0">
                      {formatISTTime(slot.startTime)} – {formatISTTime(slot.endTime)}
                    </span>
                  </div>
                ))}
              </div>
            )}
            <Link
              href="/schedule"
              className="inline-flex items-center gap-2 text-sm font-semibold text-sky-400 hover:underline pt-1"
            >
              View full schedule <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="space-y-4">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-sky-400">
              Getting Here
            </span>
            <h2 className="font-serif text-3xl font-bold text-white">
              Campus Venue &amp; Directions
            </h2>
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
              <div className="flex items-start gap-3">
                <Compass className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <strong className="text-white text-base block">
                    {settings?.campusName || "Host Campus"}
                  </strong>
                  <p className="text-sm text-slate-300">
                    {settings?.campusAddress || "Campus address will be confirmed prior to registration opening."}
                  </p>
                </div>
              </div>
              {settings?.campusDirections && (
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-300">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Arrival Directions
                  </span>
                  {settings.campusDirections}
                </div>
              )}
              <Link
                href="/register"
                className="w-full min-h-[48px] inline-flex items-center justify-center rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm"
              >
                Register free for activities
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
