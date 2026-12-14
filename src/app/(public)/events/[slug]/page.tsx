import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { getPublishedEventBySlug } from "@/db/queries/events";
import { formatISTDateTime, formatISTTime } from "@/lib/date";
import {
  MapPin,
  Clock,
  Users,
  Accessibility,
  ArrowLeft,
  Compass,
  Mic,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const ev = await getPublishedEventBySlug(slug);
  if (!ev) notFound();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <Link
        href="/events"
        className="inline-flex items-center gap-2 text-xs font-semibold text-sky-400 hover:underline"
      >
        <ArrowLeft className="w-4 h-4" /> Back to all activities
      </Link>

      <div className="rounded-2xl border border-slate-800 bg-slate-900 overflow-hidden shadow-xl">
        <div className="relative h-64 sm:h-80 bg-slate-800">
          {ev.posterUrl ? (
            <Image
              src={ev.posterUrl}
              alt={ev.title}
              fill
              unoptimized
              sizes="(max-width: 768px) 100vw, 900px"
              className="object-cover"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-sky-900/60 via-slate-900 to-cyan-950" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/65 to-black/20" />
          <div className="absolute bottom-6 left-6 right-6 space-y-2">
            <span className="inline-block px-3 py-1 rounded-full bg-slate-950/90 border border-white/15 text-xs font-semibold text-sky-300">
              Free Entry •{" "}
              {ev.remainingSeats > 0
                ? `${ev.remainingSeats} of ${ev.capacity} seats available`
                : "Currently Full"}
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-white">
              {ev.title}
            </h1>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-8">
          <p className="text-base text-slate-200 leading-relaxed">{ev.description}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-400">
                <MapPin className="w-4 h-4" /> Venue
              </div>
              <p className="text-sm text-white font-medium">{ev.venue}</p>
              {ev.directions && (
                <p className="text-xs text-slate-400 flex items-start gap-1.5 pt-1">
                  <Compass className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <span>{ev.directions}</span>
                </p>
              )}
            </div>

            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-400">
                <Clock className="w-4 h-4" /> Registration Window (IST)
              </div>
              <p className="text-xs text-slate-300">
                Opens: {formatISTDateTime(ev.registrationOpen)}
              </p>
              <p className="text-xs text-slate-300">
                Closes: {formatISTDateTime(ev.registrationClose)}
              </p>
            </div>
          </div>

          {ev.accessibilityInfo && (
            <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-500/30 flex items-start gap-3">
              <Accessibility className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-300 mb-1">
                  Accessibility Information
                </h2>
                <p className="text-sm text-slate-200">{ev.accessibilityInfo}</p>
              </div>
            </div>
          )}

          {ev.speakerInfo && (
            <div className="p-4 rounded-xl bg-sky-950/30 border border-sky-500/30 flex items-start gap-3">
              <Mic className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-sky-300 mb-1">
                  Confirmed Speaker Details
                </h2>
                <p className="text-sm text-slate-200">{ev.speakerInfo}</p>
              </div>
            </div>
          )}

          {/* Schedule Slots */}
          <div className="space-y-3">
            <h2 className="font-serif text-xl font-bold text-white">
              Schedule Slots (IST)
            </h2>
            <div className="space-y-2">
              {ev.schedules.map((slot) => (
                <div
                  key={slot.id}
                  className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-sm font-semibold text-white">
                      {slot.sessionLabel || ev.title}
                    </div>
                    <div className="text-xs text-slate-400">{slot.venue}</div>
                  </div>
                  <div className="text-xs font-semibold text-sky-300">
                    {formatISTDateTime(slot.startTime)} – {formatISTTime(slot.endTime)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Public Coordinator List (Names, Roles, Duties only — no private contacts) */}
          <div className="space-y-3">
            <h2 className="font-serif text-xl font-bold text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-sky-400" />
              Activity Coordinators
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {ev.coordinators.map((coord, idx) => (
                <div
                  key={`${coord.slot}-${idx}`}
                  className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1"
                >
                  <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                    {coord.slot === "FACULTY"
                      ? "Faculty Coordinator"
                      : coord.slot === "STUDENT_1"
                      ? "Student Coordinator 1"
                      : "Student Coordinator 2"}
                  </span>
                  <div className="text-sm font-bold text-white">{coord.name}</div>
                  {coord.department && (
                    <div className="text-xs text-slate-400">{coord.department}</div>
                  )}
                  <p className="text-xs text-slate-300 pt-1">{coord.duty}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row gap-3">
            <Link
              href={`/register?activity=${encodeURIComponent(ev.slug)}`}
              className="flex-1 min-h-[48px] inline-flex items-center justify-center rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm px-6"
            >
              Register free for this activity
            </Link>
            <Link
              href="/dashboard"
              className="min-h-[48px] inline-flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm px-6"
            >
              Go to My Buddy Connect
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
