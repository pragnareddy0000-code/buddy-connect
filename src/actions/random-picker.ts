"use server";

import { db } from "@/db";
import {
  localities,
  travelOrigins,
  programSettings,
  drawSeries,
  draws,
  drawCandidates,
  drawResults,
} from "@/db/schema";
import { getAuthorizedActor } from "@/lib/auth/permissions";
import { computeSeriesEligibility } from "@/db/queries/random-picker";
import { pickWinners } from "@/lib/random-picker";
import { calculateHaversineKm, normalizeLocalityText, normalizePinCode } from "@/lib/geo";
import { parseISTDateTimeLocal } from "@/lib/date";
import { logAudit } from "@/lib/audit";
import { eq, lte, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export type PickerActionResult = {
  success?: boolean;
  error?: string;
  drawId?: string;
  message?: string;
};

export async function addLocalityAction(
  _prevState: PickerActionResult | null,
  formData: FormData
): Promise<PickerActionResult> {
  const actor = await getAuthorizedActor(["ADMIN"]);
  if (!actor) return { error: "Administrator privileges required." };

  const name = (formData.get("name") as string)?.trim() || "";
  const state = (formData.get("state") as string)?.trim() || "";
  const pinCode = normalizePinCode(formData.get("pinCode") as string);
  const lat = parseFloat(formData.get("latitude") as string);
  const lng = parseFloat(formData.get("longitude") as string);
  const source = (formData.get("source") as string)?.trim() || "admin-reviewed";

  if (!name || !state || isNaN(lat) || isNaN(lng)) {
    return { error: "Locality name, state, latitude, and longitude are required." };
  }

  await db.transaction(async (tx) => {
    const [inserted] = await tx
      .insert(localities)
      .values({
        name,
        normalizedName: normalizeLocalityText(name),
        state,
        pinCode,
        latitude: lat,
        longitude: lng,
        source,
        isReviewed: true,
      })
      .returning();

    await logAudit(
      {
        actorId: actor.user.id,
        action: "LOCALITY_ADDED",
        targetType: "locality",
        targetId: inserted.id,
        metadata: { name, state, pinCode },
      },
      tx
    );
  });

  revalidatePath("/admin/random-picker");
  return { success: true, message: `Added locality ${name}, ${state}.` };
}

export async function resolveTravelOriginAction(
  _prevState: PickerActionResult | null,
  formData: FormData
): Promise<PickerActionResult> {
  const actor = await getAuthorizedActor(["ADMIN"]);
  if (!actor) return { error: "Administrator privileges required." };

  const originId = (formData.get("originId") as string)?.trim();
  const localityId = (formData.get("localityId") as string)?.trim();
  if (!originId || !localityId) {
    return { error: "Select a reviewed locality to resolve this origin." };
  }

  const [loc] = await db
    .select()
    .from(localities)
    .where(eq(localities.id, localityId))
    .limit(1);
  if (!loc) return { error: "Locality not found." };

  const [settings] = await db
    .select()
    .from(programSettings)
    .where(eq(programSettings.id, "default"))
    .limit(1);

  if (!settings || settings.campusLat == null || settings.campusLng == null) {
    return { error: "Confirm campus coordinates in Admin Settings first." };
  }

  const distanceKm = calculateHaversineKm(
    settings.campusLat,
    settings.campusLng,
    loc.latitude,
    loc.longitude
  );

  await db.transaction(async (tx) => {
    await tx
      .update(travelOrigins)
      .set({
        localityId: loc.id,
        reviewStatus: "VERIFIED",
        reviewNote: `Resolved by admin to ${loc.name}, ${loc.state}`,
        calculatedDistanceKm: distanceKm,
        updatedAt: new Date(),
      })
      .where(eq(travelOrigins.id, originId));

    await logAudit(
      {
        actorId: actor.user.id,
        action: "TRAVEL_ORIGIN_RESOLVED",
        targetType: "travel_origin",
        targetId: originId,
        metadata: { localityId: loc.id, distanceKm },
      },
      tx
    );
  });

  revalidatePath("/admin/random-picker");
  revalidatePath("/admin");
  revalidatePath("/dashboard");
  return { success: true, message: `Resolved origin (~${distanceKm.toFixed(1)} km straight-line approx.).` };
}

export async function createDrawSeriesAction(
  _prevState: PickerActionResult | null,
  formData: FormData
): Promise<PickerActionResult> {
  const actor = await getAuthorizedActor(["ADMIN"]);
  if (!actor) return { error: "Administrator privileges required." };

  const title = (formData.get("title") as string)?.trim() || "";
  const scope = formData.get("scope") as "PROGRAM_WIDE" | "EVENT";
  const eventId = (formData.get("eventId") as string)?.trim() || null;
  const minDistanceKm = parseFloat(formData.get("minDistanceKm") as string);
  const cutoffAt = parseISTDateTimeLocal(formData.get("cutoffAt") as string);
  const checkedInOnly = formData.get("checkedInOnly") === "on";
  const isPublicRuleVisible = formData.get("isPublicRuleVisible") === "on";
  const ruleSummary = (formData.get("ruleSummary") as string)?.trim() || null;

  if (!title || !scope || isNaN(minDistanceKm) || minDistanceKm < 0 || !cutoffAt) {
    return { error: "Provide title, scope, minimum distance (km), and IST cutoff time." };
  }
  if (scope === "EVENT" && !eventId) {
    return { error: "Select an activity for event-scoped draws." };
  }

  const [settings] = await db
    .select()
    .from(programSettings)
    .where(eq(programSettings.id, "default"))
    .limit(1);

  if (
    !settings ||
    !settings.campusConfirmed ||
    settings.campusLat == null ||
    settings.campusLng == null
  ) {
    return { error: "Confirm campus coordinates in Admin Settings before creating a draw series." };
  }

  await db.transaction(async (tx) => {
    const [inserted] = await tx
      .insert(drawSeries)
      .values({
        title,
        scope,
        eventId: scope === "EVENT" ? eventId : null,
        campusLat: settings.campusLat!,
        campusLng: settings.campusLng!,
        minDistanceKm,
        cutoffAt,
        checkedInOnly,
        ruleSummary,
        isPublicRuleVisible,
        createdById: actor.user.id,
      })
      .returning();

    await logAudit(
      {
        actorId: actor.user.id,
        action: "DRAW_SERIES_CREATED",
        targetType: "draw_series",
        targetId: inserted.id,
        metadata: { title, scope, minDistanceKm, checkedInOnly },
      },
      tx
    );
  });

  revalidatePath("/admin/random-picker");
  return { success: true, message: "Draw series configured." };
}

export async function runRandomDrawAction(
  _prevState: PickerActionResult | null,
  formData: FormData
): Promise<PickerActionResult> {
  const actor = await getAuthorizedActor(["ADMIN"]);
  if (!actor) return { error: "Administrator privileges required." };

  const seriesId = (formData.get("seriesId") as string)?.trim();
  const requestId = (formData.get("requestId") as string)?.trim();
  const requestedCount = parseInt(formData.get("requestedCount") as string, 10);

  if (!seriesId || !requestId || isNaN(requestedCount) || requestedCount < 1) {
    return { error: "Select a draw series, valid selection count (>= 1), and request ID." };
  }

  const outcome = await db.transaction(async (tx): Promise<PickerActionResult> => {
    // 1. Lock the draw series to prevent simultaneous draws
    const [lockedSeries] = await tx
      .select()
      .from(drawSeries)
      .where(eq(drawSeries.id, seriesId))
      .for("update");

    if (!lockedSeries) {
      return { error: "Draw series not found." };
    }

    // 2. Idempotency check: repeated submissions with the same requestId return saved draw
    const [existingDraw] = await tx
      .select()
      .from(draws)
      .where(eq(draws.requestId, requestId))
      .limit(1);

    if (existingDraw) {
      return {
        success: true,
        drawId: existingDraw.id,
        message: "Returned existing saved draw for this request.",
      };
    }

    // 3. Re-evaluate eligibility inside the locked transaction (rechecks cancellations & prior wins)
    const eligibility = await computeSeriesEligibility(tx, seriesId);

    // 4. Shortage protection: never lower distance or fill from nearby students
    if (requestedCount > eligibility.eligible.length) {
      return {
        error: `Requested ${requestedCount} selections, but only ${eligibility.eligible.length} eligible participants qualify (>= ${lockedSeries.minDistanceKm} km). Reduce the selection count or verify pending origins.`,
      };
    }

    // 5. Partial Fisher-Yates using Node crypto.randomInt
    const winners = pickWinners(eligibility.eligible, requestedCount);

    const [createdDraw] = await tx
      .insert(draws)
      .values({
        seriesId,
        requestId,
        requestedCount,
        eligibleCount: eligibility.eligible.length,
        excludedSummary: JSON.stringify(eligibility.excluded),
        adminId: actor.user.id,
      })
      .returning();

    if (eligibility.eligible.length > 0) {
      await tx.insert(drawCandidates).values(
        eligibility.eligible.map((c) => ({
          drawId: createdDraw.id,
          participantId: c.participantId,
          eligibilitySnapshot: JSON.stringify({
            distanceKm: c.distanceKm,
            localityId: c.localityId,
            registrationCode: c.registrationCode,
          }),
        }))
      );
    }

    await tx.insert(drawResults).values(
      winners.map((w, idx) => ({
        seriesId,
        drawId: createdDraw.id,
        participantId: w.participantId,
        registrationCode: w.registrationCode,
        selectionOrder: idx + 1,
        status: "SELECTED" as const,
      }))
    );

    await logAudit(
      {
        actorId: actor.user.id,
        action: "RANDOM_DRAW_EXECUTED",
        targetType: "draw",
        targetId: createdDraw.id,
        metadata: {
          seriesId,
          requestId,
          minDistanceKm: lockedSeries.minDistanceKm,
          poolSize: eligibility.eligible.length,
          selectedParticipantIds: winners.map((w) => w.participantId),
        },
      },
      tx
    );

    return {
      success: true,
      drawId: createdDraw.id,
      message: `Selected ${winners.length} participant(s) from ${eligibility.eligible.length} eligible.`,
    };
  });

  if (outcome.success) {
    revalidatePath("/admin/random-picker");
  }
  return outcome;
}

export async function replaceDrawWinnerAction(
  _prevState: PickerActionResult | null,
  formData: FormData
): Promise<PickerActionResult> {
  const actor = await getAuthorizedActor(["ADMIN"]);
  if (!actor) return { error: "Administrator privileges required." };

  const resultId = (formData.get("resultId") as string)?.trim();
  const reason = (formData.get("reason") as string)?.trim() || "";

  if (!resultId || reason.length < 3) {
    return { error: "A clear replacement reason is required." };
  }

  const outcome = await db.transaction(async (tx): Promise<PickerActionResult> => {
    const [target] = await tx
      .select()
      .from(drawResults)
      .where(eq(drawResults.id, resultId))
      .limit(1);

    if (!target) return { error: "Draw selection not found." };
    if (target.status === "REPLACED") {
      return { error: "This selection has already been replaced." };
    }

    await tx
      .select()
      .from(drawSeries)
      .where(eq(drawSeries.id, target.seriesId))
      .for("update");

    const eligibility = await computeSeriesEligibility(tx, target.seriesId);
    if (eligibility.eligible.length === 0) {
      return {
        error: "No remaining eligible participants are available in this draw series for replacement.",
      };
    }

    const [replacement] = pickWinners(eligibility.eligible, 1);

    const existingResults = await tx
      .select()
      .from(drawResults)
      .where(eq(drawResults.drawId, target.drawId));
    const nextOrder =
      existingResults.reduce((max, r) => Math.max(max, r.selectionOrder), 0) + 1;

    const [insertedReplacement] = await tx
      .insert(drawResults)
      .values({
        seriesId: target.seriesId,
        drawId: target.drawId,
        participantId: replacement.participantId,
        registrationCode: replacement.registrationCode,
        selectionOrder: nextOrder,
        status: "SELECTED",
        replacementReason: `Replacement for #${target.selectionOrder}: ${reason}`,
      })
      .returning();

    await tx
      .update(drawResults)
      .set({
        status: "REPLACED",
        replacementReason: reason,
        replacedByResultId: insertedReplacement.id,
      })
      .where(eq(drawResults.id, target.id));

    await logAudit(
      {
        actorId: actor.user.id,
        action: "DRAW_WINNER_REPLACED",
        targetType: "draw_result",
        targetId: target.id,
        metadata: {
          reason,
          replacedParticipantId: target.participantId,
          newParticipantId: replacement.participantId,
          newResultId: insertedReplacement.id,
        },
      },
      tx
    );

    return {
      success: true,
      drawId: target.drawId,
      message: `Replaced selection with ${replacement.name} (${replacement.registrationCode}).`,
    };
  });

  if (outcome.success) {
    revalidatePath("/admin/random-picker");
  }
  return outcome;
}

export async function purgeExpiredOriginsAction(): Promise<PickerActionResult> {
  const actor = await getAuthorizedActor(["ADMIN"]);
  if (!actor) return { error: "Administrator privileges required." };

  const now = new Date();
  let deletedCount = 0;

  await db.transaction(async (tx) => {
    const expired = await tx
      .delete(travelOrigins)
      .where(and(lte(travelOrigins.deleteAfter, now)))
      .returning({ id: travelOrigins.id });

    deletedCount = expired.length;
    await logAudit(
      {
        actorId: actor.user.id,
        action: "EXPIRED_TRAVEL_ORIGINS_PURGED",
        targetType: "travel_origin",
        metadata: { deletedCount },
      },
      tx
    );
  });

  revalidatePath("/admin/random-picker");
  revalidatePath("/admin/settings");
  return { success: true, message: `Purged ${deletedCount} expired origin record(s).` };
}
