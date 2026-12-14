import { calculateHaversineKm } from "./geo";
import { selectRandomWithoutReplacement } from "./crypto";

export interface CandidateEvaluationInput {
  participantId: string;
  name: string;
  institution: string | null;
  isActive: boolean;
  emailVerified: boolean;
  confirmedRegistrationCodes: string[];
  confirmedAtDates: Date[];
  hasAttendanceInScope: boolean;
  originOptedIn: boolean;
  originReviewStatus: "UNRESOLVED" | "VERIFIED" | "AMBIGUOUS" | "DECLINED" | null;
  localityId: string | null;
  localityLat: number | null;
  localityLng: number | null;
  alreadySelectedInSeries: boolean;
}

export interface EligibleCandidate {
  participantId: string;
  name: string;
  institution: string | null;
  registrationCode: string;
  localityId: string;
  distanceKm: number;
}

export interface ExclusionBreakdown {
  unverifiedOrInactive: number;
  notOptedIn: number;
  unresolvedOrAmbiguousOrigin: number;
  belowMinDistance: number;
  afterCutoff: number;
  notCheckedIn: number;
  alreadyWonInSeries: number;
}

export interface SuspectedDuplicatePair {
  participantAId: string;
  participantAName: string;
  participantBId: string;
  participantBName: string;
  reason: string;
}

export function evaluateDrawEligibility(
  candidates: CandidateEvaluationInput[],
  criteria: {
    campusLat: number;
    campusLng: number;
    minDistanceKm: number;
    cutoffAt: Date;
    checkedInOnly: boolean;
  }
): {
  eligible: EligibleCandidate[];
  excluded: ExclusionBreakdown;
  suspectedDuplicates: SuspectedDuplicatePair[];
} {
  const excluded: ExclusionBreakdown = {
    unverifiedOrInactive: 0,
    notOptedIn: 0,
    unresolvedOrAmbiguousOrigin: 0,
    belowMinDistance: 0,
    afterCutoff: 0,
    notCheckedIn: 0,
    alreadyWonInSeries: 0,
  };

  const eligible: EligibleCandidate[] = [];

  for (const c of candidates) {
    if (!c.isActive || !c.emailVerified) {
      excluded.unverifiedOrInactive += 1;
      continue;
    }

    if (c.alreadySelectedInSeries) {
      excluded.alreadyWonInSeries += 1;
      continue;
    }

    // Must have at least one confirmed registration at or before cutoff
    const validCutoffIdx = c.confirmedAtDates.findIndex(
      (d) => d.getTime() <= criteria.cutoffAt.getTime()
    );
    if (validCutoffIdx === -1 || c.confirmedRegistrationCodes.length === 0) {
      excluded.afterCutoff += 1;
      continue;
    }

    if (criteria.checkedInOnly && !c.hasAttendanceInScope) {
      excluded.notCheckedIn += 1;
      continue;
    }

    if (!c.originOptedIn || c.originReviewStatus === "DECLINED") {
      excluded.notOptedIn += 1;
      continue;
    }

    if (
      c.originReviewStatus !== "VERIFIED" ||
      !c.localityId ||
      c.localityLat == null ||
      c.localityLng == null
    ) {
      excluded.unresolvedOrAmbiguousOrigin += 1;
      continue;
    }

    const distanceKm = calculateHaversineKm(
      criteria.campusLat,
      criteria.campusLng,
      c.localityLat,
      c.localityLng
    );

    // Inclusive unrounded comparison: 99.9 < 100 (excluded), 100.0 >= 100 (included)
    if (distanceKm < criteria.minDistanceKm) {
      excluded.belowMinDistance += 1;
      continue;
    }

    eligible.push({
      participantId: c.participantId,
      name: c.name,
      institution: c.institution,
      registrationCode: c.confirmedRegistrationCodes[validCutoffIdx] || c.confirmedRegistrationCodes[0],
      localityId: c.localityId,
      distanceKm,
    });
  }

  // Detect suspected duplicate accounts privately (same normalized name + institution or same normalized name + locality)
  const suspectedDuplicates: SuspectedDuplicatePair[] = [];
  for (let i = 0; i < eligible.length; i++) {
    for (let j = i + 1; j < eligible.length; j++) {
      const a = eligible[i];
      const b = eligible[j];
      const nameA = a.name.toLowerCase().trim().replace(/\s+/g, " ");
      const nameB = b.name.toLowerCase().trim().replace(/\s+/g, " ");
      if (nameA !== nameB) continue;

      const instA = (a.institution || "").toLowerCase().trim();
      const instB = (b.institution || "").toLowerCase().trim();
      if (instA && instB && instA === instB) {
        suspectedDuplicates.push({
          participantAId: a.participantId,
          participantAName: a.name,
          participantBId: b.participantId,
          participantBName: b.name,
          reason: `Same name and institution (${a.institution})`,
        });
      } else if (a.localityId === b.localityId) {
        suspectedDuplicates.push({
          participantAId: a.participantId,
          participantAName: a.name,
          participantBId: b.participantId,
          participantBName: b.name,
          reason: "Same name and matched locality",
        });
      }
    }
  }

  return { eligible, excluded, suspectedDuplicates };
}

export function pickWinners(eligible: EligibleCandidate[], count: number) {
  return selectRandomWithoutReplacement(eligible, count);
}
