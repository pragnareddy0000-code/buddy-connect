import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { getPublishedEventBySlug } from "@/db/queries/events";
import { REGISTRATIONS_COMING_SOON } from "@/config/site";
import { getEventPoster } from "@/lib/event-posters";
import { formatCoordinatorSlotLabel } from "@/lib/coordinator-labels";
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

  const poster = getEventPoster(ev.slug, ev.posterUrl);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-28 pb-16 space-y-8">
      <Link
        href="/events"
        className="inline-flex items-center gap-2 text-xs font-semibold text-[#FB923C] uppercase tracking-wider hover:underline"
      >
        <ArrowLeft className="w-4 h-4" /> Back to all activities
      </Link>

      <div className="rounded-2xl border border-[#3B82F6]/30 bg-[#132242] overflow-hidden shadow-xl">
        <div className="relative h-64 sm:h-80 bg-[#0B162C]">
          {poster ? (
            <Image
              src={poster}
              alt={ev.title}
              fill
              unoptimized
              sizes="(max-width: 768px) 100vw, 900px"
              className="object-cover object-[center_20%]"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-[#1D4ED8]/45 via-[#132242] to-[#0B162C]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B162C] via-[#0B162C]/65 to-black/20" />
          <div className="absolute bottom-6 left-6 right-6 space-y-2">
            <span className="inline-block px-3 py-1 rounded-full bg-[#0B162C]/90 border border-[#3B82F6]/40 text-xs font-bold uppercase tracking-wider text-[#FB923C]">
              Free Entry
            </span>
            <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#F8FAFF]">
              {ev.title}
            </h1>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-8">
          <p className="text-base text-[#F8FAFF]/85 leading-relaxed">{ev.description}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-[#0B162C] border border-[#3B82F6]/25 space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#FB923C]">
                <MapPin className="w-4 h-4" /> Venue
              </div>
              <p className="text-sm text-[#F8FAFF] font-medium">{ev.venue}</p>
              {ev.directions && (
                <p className="text-xs text-[#F8FAFF]/65 flex items-start gap-1.5 pt-1">
                  <Compass className="w-3.5 h-3.5 text-[#FB923C] shrink-0 mt-0.5" />
                  <span>{ev.directions}</span>
                </p>
              )}
            </div>

            <div className="p-4 rounded-xl bg-[#0B162C] border border-[#3B82F6]/25 space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#FB923C]">
                <Clock className="w-4 h-4" /> Date &amp; Time
              </div>
              <p className="text-sm text-[#F8FAFF] font-medium">Coming Soon</p>
            </div>
          </div>

          {ev.accessibilityInfo && (
            <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-500/30 flex items-start gap-3">
              <Accessibility className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-300 mb-1">
                  Accessibility Information
                </h2>
                <p className="text-sm text-[#F8FAFF]/85">{ev.accessibilityInfo}</p>
              </div>
            </div>
          )}

          {ev.speakerInfo && (
            <div className="p-4 rounded-xl bg-[#EA580C]/20 border border-[#3B82F6]/35 flex items-start gap-3">
              <Mic className="w-5 h-5 text-[#FB923C] shrink-0 mt-0.5" />
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#FB923C] mb-1">
                  Confirmed Speaker Details
                </h2>
                <p className="text-sm text-[#F8FAFF]/85">{ev.speakerInfo}</p>
              </div>
            </div>
          )}

          {/* Schedule Slots */}
          <div className="space-y-3">
            <h2 className="font-serif text-2xl font-bold text-[#F8FAFF]">
              Schedule Slots
            </h2>
            <div className="space-y-2">
              {ev.schedules.map((slot) => (
                <div
                  key={slot.id}
                  className="p-4 rounded-xl bg-[#0B162C] border border-[#3B82F6]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-sm font-semibold text-[#F8FAFF]">
                      {slot.sessionLabel || ev.title}
                    </div>
                    <div className="text-xs text-[#F8FAFF]/65">{slot.venue}</div>
                  </div>
                  <div className="text-xs font-semibold text-[#FB923C]">
                    Coming Soon
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Public Coordinator List (Names, Roles, Duties only — no private contacts) */}
          <div className="space-y-3">
            <h2 className="font-serif text-2xl font-bold text-[#F8FAFF] flex items-center gap-2">
              <Users className="w-5 h-5 text-[#FB923C]" />
              Activity Coordinators
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {ev.coordinators.map((coord, idx) => (
                <div
                  key={`${coord.slot}-${idx}`}
                  className="p-4 rounded-xl bg-[#0B162C] border border-[#3B82F6]/25 space-y-1"
                >
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#FB923C]">
                    {formatCoordinatorSlotLabel(coord.slot)}
                  </span>
                  <div className="text-sm font-bold text-[#F8FAFF]">{coord.name}</div>
                  {coord.department && (
                    <div className="text-xs text-[#F8FAFF]/60">{coord.department}</div>
                  )}
                  <p className="text-xs text-[#F8FAFF]/80 pt-1">{coord.duty}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-[#3B82F6]/20 flex flex-col sm:flex-row gap-3">
            {REGISTRATIONS_COMING_SOON ? (
              <span className="flex-1 min-h-[48px] inline-flex items-center justify-center rounded-full bg-[#0B162C] text-[#FB923C] border border-[#FB923C]/40 font-bold text-xs uppercase tracking-widest px-6">
                Registrations Coming Soon
              </span>
            ) : (
              <Link
                href={`/register?activity=${encodeURIComponent(ev.slug)}`}
                className="flex-1 min-h-[48px] inline-flex items-center justify-center rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-[#F8FAFF] border border-[#FB923C]/40 font-bold text-xs uppercase tracking-widest px-6 transition-colors"
              >
                Register free for this activity
              </Link>
            )}
            <Link
              href="/dashboard"
              className="min-h-[48px] inline-flex items-center justify-center rounded-full bg-[#0B162C] border border-[#3B82F6]/30 hover:border-[#FB923C] text-[#F8FAFF] font-semibold text-xs uppercase tracking-wider px-6 transition-colors"
            >
              Go to My Buddy Connect
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
