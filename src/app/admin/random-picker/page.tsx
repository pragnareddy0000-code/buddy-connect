import { db } from "@/db";
import { events } from "@/db/schema";
import { getProgramSettings } from "@/db/queries/events";
import {
  getAllLocalities,
  getUnresolvedTravelOrigins,
  getDrawSeriesList,
  computeSeriesEligibility,
} from "@/db/queries/random-picker";
import { asc } from "drizzle-orm";
import { RandomPickerClient } from "./picker-client";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function AdminRandomPickerPage() {
  const [settings, allEvents, localities, origins, seriesList] = await Promise.all([
    getProgramSettings(),
    db.select({ id: events.id, title: events.title }).from(events).orderBy(asc(events.sortOrder)),
    getAllLocalities(),
    getUnresolvedTravelOrigins(),
    getDrawSeriesList(),
  ]);

  const seriesWithPreview = await Promise.all(
    seriesList.map(async (s) => {
      const preview = await computeSeriesEligibility(db, s.id);
      return {
        ...s,
        cutoffAt: s.cutoffAt.toISOString(),
        draws: s.draws.map((d) => ({
          ...d,
          runAt: d.runAt.toISOString(),
        })),
        preview: {
          totalDistinctRegistrants: preview.totalDistinctRegistrants,
          eligibleCount: preview.eligible.length,
          excluded: preview.excluded,
          suspectedDuplicates: preview.suspectedDuplicates,
        },
      };
    })
  );

  return (
    <div className="space-y-8">
      <div className="border-b border-[#3B82F6]/25 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.25em] text-[#FB923C]">
            Distant-Traveller Selection
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#F8FAFF] mt-1">
            Distance-Based Random Picker
          </h1>
          <p className="text-sm text-[#F8FAFF]/65 mt-1">
            Approximate straight-line distance (Haversine, R = 6,371 km) from confirmed campus coordinates to reviewed locality centres.
          </p>
        </div>
        <Link
          href="/admin/settings"
          className="px-4 py-2 rounded-full bg-[#132242] border border-[#3B82F6]/30 hover:border-[#FB923C] text-[#F8FAFF] text-xs font-semibold shrink-0 transition-colors"
        >
          Campus Coords: {settings?.campusConfirmed ? "Confirmed ✓" : "Unconfirmed"}
        </Link>
      </div>

      <RandomPickerClient
        campusConfirmed={Boolean(settings?.campusConfirmed)}
        events={allEvents}
        localities={localities}
        origins={origins.map((o) => ({
          ...o.origin,
          participantName: o.participantName,
          participantEmail: o.participantEmail,
          localityName: o.localityName,
          localityState: o.localityState,
        }))}
        seriesList={seriesWithPreview}
      />
    </div>
  );
}
