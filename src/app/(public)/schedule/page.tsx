import Link from "next/link";
import { getPublicSchedule } from "@/db/queries/events";
import { formatISTDate, formatISTTime } from "@/lib/date";
import { Clock, MapPin, Accessibility } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function PublicSchedulePage() {
  const slots = await getPublicSchedule();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="border-b border-slate-800 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-sky-400">
            India Standard Time (IST)
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-white mt-1">
            Program Schedule
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Check session timings before registering so your selected activities do not overlap.
          </p>
        </div>
        <Link
          href="/register"
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm inline-flex items-center justify-center"
        >
          Register free
        </Link>
      </div>

      {slots.length === 0 ? (
        <div className="p-10 rounded-2xl border border-slate-800 bg-slate-900 text-center text-sm text-slate-400">
          Schedule slots will appear once activities are published.
        </div>
      ) : (
        <div className="space-y-4">
          {slots.map((slot) => (
            <div
              key={slot.id}
              className="p-5 rounded-2xl border border-slate-800 bg-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-sky-400">
                  {formatISTDate(slot.startTime)}
                </div>
                <Link
                  href={`/events/${slot.eventSlug}`}
                  className="font-serif text-xl font-bold text-white hover:text-sky-300 block"
                >
                  {slot.eventTitle}
                </Link>
                {slot.sessionLabel && (
                  <p className="text-xs text-slate-300">{slot.sessionLabel}</p>
                )}
                <div className="flex flex-wrap gap-4 text-xs text-slate-400 pt-1">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-sky-400" />
                    {slot.venue}
                  </span>
                  {slot.accessibilityInfo && (
                    <span className="inline-flex items-center gap-1.5 text-emerald-300">
                      <Accessibility className="w-3.5 h-3.5" />
                      Accessible option available
                    </span>
                  )}
                </div>
              </div>

              <div className="sm:text-right shrink-0">
                <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs font-semibold text-sky-300">
                  <Clock className="w-3.5 h-3.5" />
                  {formatISTTime(slot.startTime)} – {formatISTTime(slot.endTime)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
