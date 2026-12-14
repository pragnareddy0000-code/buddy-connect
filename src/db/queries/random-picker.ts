import { db } from "../index";
import {
  drawSeries,
  draws,
  drawResults,
  localities,
  travelOrigins,
  profiles,
  registrations,
  attendance,
  events,
} from "../schema";
import { evaluateDrawEligibility, type CandidateEvaluationInput } from "@/lib/random-picker";
import { and, asc, desc, eq, sql } from "drizzle-orm";

type DbOrTx = Pick<typeof db, "select" | "execute">;

export async function getAllLocalities() {
  return await db
    .select()
    .from(localities)
    .orderBy(asc(localities.state), asc(localities.name));
}

export async function getUnresolvedTravelOrigins() {
  const rows = await db
    .select({
      origin: travelOrigins,
      participantName: profiles.name,
      participantEmail: profiles.email,
      localityName: localities.name,
      localityState: localities.state,
    })
    .from(travelOrigins)
    .innerJoin(profiles, eq(travelOrigins.participantId, profiles.id))
    .leftJoin(localities, eq(travelOrigins.localityId, localities.id))
    .where(eq(travelOrigins.optedIn, true))
    .orderBy(desc(travelOrigins.updatedAt));

  return rows;
}

export async function getDrawSeriesList() {
  const seriesRows = await db
    .select({
      series: drawSeries,
      eventTitle: events.title,
    })
    .from(drawSeries)
    .leftJoin(events, eq(drawSeries.eventId, events.id))
    .orderBy(desc(drawSeries.createdAt));

  const allDraws = await db
    .select({
      draw: draws,
      adminName: profiles.name,
    })
    .from(draws)
    .innerJoin(profiles, eq(draws.adminId, profiles.id))
    .orderBy(desc(draws.runAt));

  const allResults = await db
    .select({
      result: drawResults,
      participantName: profiles.name,
    })
    .from(drawResults)
    .innerJoin(profiles, eq(drawResults.participantId, profiles.id))
    .orderBy(asc(drawResults.selectionOrder));

  return seriesRows.map((s) => ({
    ...s.series,
    eventTitle: s.eventTitle,
    draws: allDraws
      .filter((d) => d.draw.seriesId === s.series.id)
      .map((d) => ({
        ...d.draw,
        adminName: d.adminName,
        results: allResults
          .filter((r) => r.result.drawId === d.draw.id)
          .map((r) => ({
            ...r.result,
            participantName: r.participantName,
          })),
      })),
  }));
}

/**
 * Evaluates eligible candidates for a draw series. Can run inside a DB transaction.
 */
export async function computeSeriesEligibility(
  executor: DbOrTx,
  seriesId: string
) {
  const [series] = await executor
    .select()
    .from(drawSeries)
    .where(eq(drawSeries.id, seriesId))
    .limit(1);

  if (!series) {
    throw new Error("Draw series not found.");
  }

  // Fetch emailVerified flags from Neon Auth user table
  const authUsersRes = await executor.execute(
    sql`SELECT id, "emailVerified" FROM neon_auth."user"`
  );
  const verifiedAuthIds = new Set<string>();
  for (const row of authUsersRes.rows as Array<{ id: string; emailVerified: boolean }>) {
    if (row.emailVerified) verifiedAuthIds.add(row.id);
  }

  // Fetch all CONFIRMED registrations within scope
  const regConditions = [eq(registrations.status, "CONFIRMED")];
  if (series.scope === "EVENT" && series.eventId) {
    regConditions.push(eq(registrations.eventId, series.eventId));
  }

  const scopedRegs = await executor
    .select({
      participantId: profiles.id,
      userId: profiles.userId,
      name: profiles.name,
      institution: profiles.institution,
      isActive: profiles.isActive,
      registrationCode: registrations.registrationCode,
      confirmedAt: registrations.confirmedAt,
      attendanceId: attendance.id,
    })
    .from(registrations)
    .innerJoin(profiles, eq(registrations.participantId, profiles.id))
    .leftJoin(attendance, eq(attendance.registrationId, registrations.id))
    .where(and(...regConditions));

  // Fetch all travel origins + localities
  const origins = await executor
    .select({
      participantId: travelOrigins.participantId,
      optedIn: travelOrigins.optedIn,
      reviewStatus: travelOrigins.reviewStatus,
      localityId: travelOrigins.localityId,
      lat: localities.latitude,
      lng: localities.longitude,
    })
    .from(travelOrigins)
    .leftJoin(localities, eq(travelOrigins.localityId, localities.id));

  const originMap = new Map(origins.map((o) => [o.participantId, o]));

  // Fetch prior participants already selected/replaced in this draw series
  const priorWinners = await executor
    .select({ participantId: drawResults.participantId })
    .from(drawResults)
    .where(eq(drawResults.seriesId, seriesId));
  const priorWinnerSet = new Set(priorWinners.map((w) => w.participantId));

  // Deduplicate registrations by participantId
  const byParticipant = new Map<string, CandidateEvaluationInput>();
  for (const r of scopedRegs) {
    const existing = byParticipant.get(r.participantId);
    const origin = originMap.get(r.participantId);
    if (!existing) {
      byParticipant.set(r.participantId, {
        participantId: r.participantId,
        name: r.name,
        institution: r.institution,
        isActive: r.isActive,
        emailVerified: verifiedAuthIds.has(r.userId),
        confirmedRegistrationCodes: [r.registrationCode],
        confirmedAtDates: [r.confirmedAt],
        hasAttendanceInScope: Boolean(r.attendanceId),
        originOptedIn: Boolean(origin?.optedIn),
        originReviewStatus: origin?.reviewStatus ?? null,
        localityId: origin?.localityId ?? null,
        localityLat: origin?.lat ?? null,
        localityLng: origin?.lng ?? null,
        alreadySelectedInSeries: priorWinnerSet.has(r.participantId),
      });
    } else {
      existing.confirmedRegistrationCodes.push(r.registrationCode);
      existing.confirmedAtDates.push(r.confirmedAt);
      if (r.attendanceId) existing.hasAttendanceInScope = true;
    }
  }

  const evaluation = evaluateDrawEligibility(
    Array.from(byParticipant.values()),
    {
      campusLat: series.campusLat,
      campusLng: series.campusLng,
      minDistanceKm: series.minDistanceKm,
      cutoffAt: series.cutoffAt,
      checkedInOnly: series.checkedInOnly,
    }
  );

  return {
    series,
    totalDistinctRegistrants: byParticipant.size,
    ...evaluation,
  };
}

/**
 * Projector-safe draw reveal payload: excludes email, PIN code, and distance.
 */
export async function getDrawRevealData(drawId: string) {
  const [drawRow] = await db
    .select({
      draw: draws,
      series: drawSeries,
    })
    .from(draws)
    .innerJoin(drawSeries, eq(draws.seriesId, drawSeries.id))
    .where(eq(draws.id, drawId))
    .limit(1);

  if (!drawRow) return null;

  const winners = await db
    .select({
      id: drawResults.id,
      selectionOrder: drawResults.selectionOrder,
      registrationCode: drawResults.registrationCode,
      status: drawResults.status,
      replacementReason: drawResults.replacementReason,
      name: profiles.name,
      institution: profiles.institution,
    })
    .from(drawResults)
    .innerJoin(profiles, eq(drawResults.participantId, profiles.id))
    .where(eq(drawResults.drawId, drawId))
    .orderBy(asc(drawResults.selectionOrder));

  return {
    drawId: drawRow.draw.id,
    seriesTitle: drawRow.series.title,
    runAt: drawRow.draw.runAt,
    eligibleCount: drawRow.draw.eligibleCount,
    requestedCount: drawRow.draw.requestedCount,
    winners,
  };
}
