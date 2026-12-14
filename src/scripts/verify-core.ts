import assert from "node:assert/strict";
import { calculateHaversineKm, EARTH_RADIUS_KM } from "../lib/geo";
import {
  evaluateDrawEligibility,
  pickWinners,
  type CandidateEvaluationInput,
} from "../lib/random-picker";
import {
  generateOpaqueToken,
  hashQrToken,
  encryptQrToken,
  decryptQrToken,
} from "../lib/crypto";
import { intervalsOverlap } from "../lib/date";

function testGeoBoundaries() {
  assert.equal(EARTH_RADIUS_KM, 6371);

  const campusLat = 14.1652;
  const campusLng = 77.8117;

  // Same point = 0 km
  assert.equal(calculateHaversineKm(campusLat, campusLng, campusLat, campusLng), 0);

  // Construct points at ~99.9 km and ~100.0 km north of campus
  const kmPerDegLat = (Math.PI / 180) * 6371;
  const point99_9Lat = campusLat + 99.9 / kmPerDegLat;
  const point100_0Lat = campusLat + 100.0 / kmPerDegLat;

  const d999 = calculateHaversineKm(campusLat, campusLng, point99_9Lat, campusLng);
  const d1000 = calculateHaversineKm(campusLat, campusLng, point100_0Lat, campusLng);

  assert.ok(d999 < 100, `Expected < 100 km, got ${d999}`);
  assert.ok(d1000 >= 99.999, `Expected ~100 km, got ${d1000}`);

  const cutoff = new Date("2026-12-25T23:59:00+05:30");
  const candidates: CandidateEvaluationInput[] = [
    {
      participantId: "p-99-9",
      name: "Near Student",
      institution: "Inst A",
      isActive: true,
      emailVerified: true,
      confirmedRegistrationCodes: ["BC26-AAAA11"],
      confirmedAtDates: [new Date("2026-12-20T10:00:00+05:30")],
      hasAttendanceInScope: true,
      originOptedIn: true,
      originReviewStatus: "VERIFIED",
      localityId: "loc-99",
      localityLat: point99_9Lat,
      localityLng: campusLng,
      alreadySelectedInSeries: false,
    },
    {
      participantId: "p-100-0",
      name: "Exact Boundary Student",
      institution: "Inst B",
      isActive: true,
      emailVerified: true,
      confirmedRegistrationCodes: ["BC26-BBBB22"],
      confirmedAtDates: [new Date("2026-12-20T10:00:00+05:30")],
      hasAttendanceInScope: true,
      originOptedIn: true,
      originReviewStatus: "VERIFIED",
      localityId: "loc-100",
      localityLat: point100_0Lat + 0.0001,
      localityLng: campusLng,
      alreadySelectedInSeries: false,
    },
    {
      participantId: "p-unverified",
      name: "Unverified Student",
      institution: "Inst C",
      isActive: true,
      emailVerified: false,
      confirmedRegistrationCodes: ["BC26-CCCC33"],
      confirmedAtDates: [new Date("2026-12-20T10:00:00+05:30")],
      hasAttendanceInScope: true,
      originOptedIn: true,
      originReviewStatus: "VERIFIED",
      localityId: "loc-100",
      localityLat: point100_0Lat + 0.0001,
      localityLng: campusLng,
      alreadySelectedInSeries: false,
    },
    {
      participantId: "p-unresolved",
      name: "Unresolved Origin Student",
      institution: "Inst D",
      isActive: true,
      emailVerified: true,
      confirmedRegistrationCodes: ["BC26-DDDD44"],
      confirmedAtDates: [new Date("2026-12-20T10:00:00+05:30")],
      hasAttendanceInScope: true,
      originOptedIn: true,
      originReviewStatus: "UNRESOLVED",
      localityId: null,
      localityLat: null,
      localityLng: null,
      alreadySelectedInSeries: false,
    },
  ];

  const evalRes = evaluateDrawEligibility(candidates, {
    campusLat,
    campusLng,
    minDistanceKm: 100,
    cutoffAt: cutoff,
    checkedInOnly: false,
  });

  assert.equal(evalRes.eligible.length, 1);
  assert.equal(evalRes.eligible[0].participantId, "p-100-0");
  assert.equal(evalRes.excluded.belowMinDistance, 1);
  assert.equal(evalRes.excluded.unverifiedOrInactive, 1);
  assert.equal(evalRes.excluded.unresolvedOrAmbiguousOrigin, 1);

  // Shortage check must throw rather than filling from nearby
  assert.throws(() => pickWinners(evalRes.eligible, 2));
}

function testPickerUniquenessAndCrypto() {
  const pool = Array.from({ length: 12 }, (_, idx) => ({
    participantId: `p-${idx}`,
    name: `Student ${idx}`,
    institution: "College",
    registrationCode: `BC26-CODE${idx}`,
    localityId: "loc-1",
    distanceKm: 150,
  }));

  const selected = pickWinners(pool, 3);
  assert.equal(selected.length, 3);
  assert.equal(new Set(selected.map((s) => s.participantId)).size, 3);

  const token = generateOpaqueToken(24);
  const hash1 = hashQrToken(token);
  const hash2 = hashQrToken(token);
  assert.equal(hash1, hash2);

  const encrypted = encryptQrToken(token);
  assert.notEqual(encrypted, token);
  assert.equal(decryptQrToken(encrypted), token);
}

function testScheduleOverlaps() {
  assert.equal(
    intervalsOverlap(
      "2026-12-28T09:30:00+05:30",
      "2026-12-28T10:30:00+05:30",
      "2026-12-28T10:30:00+05:30",
      "2026-12-28T11:30:00+05:30"
    ),
    false
  );
  assert.equal(
    intervalsOverlap(
      "2026-12-28T09:30:00+05:30",
      "2026-12-28T10:45:00+05:30",
      "2026-12-28T10:30:00+05:30",
      "2026-12-28T11:30:00+05:30"
    ),
    true
  );
}

testGeoBoundaries();
testPickerUniquenessAndCrypto();
testScheduleOverlaps();
console.log("All Buddy Connect core verification assertions passed.");
