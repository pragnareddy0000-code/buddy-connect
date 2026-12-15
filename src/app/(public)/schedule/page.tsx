import Link from "next/link";
import { getPublicSchedule } from "@/db/queries/events";
import { formatISTDate, formatISTTime } from "@/lib/date";
import { Clock, MapPin, Accessibility } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function PublicSchedulePage() {
  const slots = await getPublicSchedule();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-28 pb-16 space-y-8">
      <div className="border-b border-[#D4A72C]/25 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.25em] text-[#E5BE45]">
            India Standard Time (IST)
          </span>
          <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#FFF9EF] mt-1">
            Program Schedule
          </h1>
        </div>
        <Link
          href="/register"
          className="min-h-[44px] px-6 py-2.5 rounded-full bg-[#9E1B23] hover:bg-[#6E1018] text-[#FFF9EF] border border-[#E5BE45]/40 font-bold text-xs uppercase tracking-widest inline-flex items-center justify-center transition-colors"
        >
          Register free
        </Link>
      </div>

      {slots.length === 0 ? (
        <div className="p-10 rounded-2xl border border-[#D4A72C]/25 bg-[#1A1512] text-center text-sm text-[#FFF9EF]/65">
          Schedule slots will appear once activities are published.
        </div>
      ) : (
        <div className="space-y-4">
          {slots.map((slot) => (
            <div
              key={slot.id}
              className="p-5 rounded-2xl border border-[#D4A72C]/25 bg-[#1A1512] flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[#E5BE45] transition-colors"
            >
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-[#E5BE45]">
                  {formatISTDate(slot.startTime)}
                </div>
                <Link
                  href={`/events/${slot.eventSlug}`}
                  className="font-serif text-2xl font-bold text-[#FFF9EF] hover:text-[#E5BE45] block transition-colors"
                >
                  {slot.eventTitle}
                </Link>
                {slot.sessionLabel && (
                  <p className="text-xs text-[#FFF9EF]/80">{slot.sessionLabel}</p>
                )}
                <div className="flex flex-wrap gap-4 text-xs text-[#FFF9EF]/65 pt-1">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#E5BE45]" />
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
                <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#111111] border border-[#D4A72C]/30 text-xs font-semibold text-[#E5BE45]">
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
