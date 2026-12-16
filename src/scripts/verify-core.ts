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
import {
  arePhonesSame,
  canonicalizePhone,
  institutionFriendSchema,
  phoneSchema,
  studentProfileSchema,
} from "../lib/validations/profile";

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

function testInputValidations() {
  assert.equal(canonicalizePhone("+91 98765 43210"), "9876543210");
  assert.equal(canonicalizePhone("09876543210"), "9876543210");
  assert.equal(arePhonesSame("+91 9876543210", "98765-43210"), true);
  assert.equal(arePhonesSame("9876543210", "9876543211"), false);

  assert.equal(phoneSchema.safeParse("9876543210").success, true);
  assert.equal(phoneSchema.safeParse("+91 98765 43210").success, true);
  assert.equal(phoneSchema.safeParse("12345").success, false);
  assert.equal(phoneSchema.safeParse("0000000000").success, false);
  assert.equal(phoneSchema.safeParse("9999999999").success, false);
  assert.equal(phoneSchema.safeParse("abcdefghij").success, false);

  assert.equal(
    studentProfileSchema.safeParse({
      name: "Ananya Sharma",
      institution: "Sanskrithi School of Engineering",
      department: "CSE",
      year: "2nd Year",
      phone: "9876543210",
    }).success,
    true
  );
  assert.equal(
    studentProfileSchema.safeParse({
      name: "123",
      institution: "Sanskrithi School of Engineering",
      department: "CSE",
      year: "2nd Year",
      phone: "9876543210",
    }).success,
    false
  );

  const parsedFriend = institutionFriendSchema.safeParse({
    friendName: "Rahul Kumar",
    department: "ECE",
    year: "2nd Year",
    rollOrEmail: "24xx1a0501",
    phone: "9876543211",
  });
  assert.equal(parsedFriend.success, true);
  if (parsedFriend.success) {
    assert.equal(parsedFriend.data.rollOrEmail, "24XX1A0501");
  }

  assert.equal(
    institutionFriendSchema.safeParse({
      friendName: "Rahul Kumar",
      department: "ECE",
      year: "2nd Year",
      rollOrEmail: "bad roll!",
      phone: "9876543211",
    }).success,
    false
  );
}

testGeoBoundaries();
testPickerUniquenessAndCrypto();
testScheduleOverlaps();
testInputValidations();
console.log("All Buddy Connect core verification assertions passed.");
