import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import assert from "node:assert/strict";
import { db, pool } from "../db";
import {
  events,
  institutionFriends,
  profiles,
  registrations,
  attendance,
} from "../db/schema";
import {
  generateOpaqueToken,
  hashQrToken,
  encryptQrToken,
  generateRegistrationCode,
} from "../lib/crypto";
import { and, eq, sql } from "drizzle-orm";

async function attemptSeatRegistration(eventId: string, participantId: string) {
  return await db.transaction(async (tx) => {
    const [ev] = await tx
      .select()
      .from(events)
      .where(eq(events.id, eventId))
      .for("update");

    if (!ev) throw new Error("Missing test event");

    const [existing] = await tx
      .select()
      .from(registrations)
      .where(
        and(
          eq(registrations.eventId, eventId),
          eq(registrations.participantId, participantId)
        )
      )
      .limit(1);

    if (existing && existing.status === "CONFIRMED") {
      return { outcome: "already_registered" as const, code: existing.registrationCode };
    }

    const [countRow] = await tx
      .select({ count: sql<number>`count(*)::int` })
      .from(registrations)
      .where(
        and(
          eq(registrations.eventId, eventId),
          eq(registrations.status, "CONFIRMED")
        )
      );

    if ((countRow?.count || 0) >= ev.capacity) {
      return { outcome: "full" as const };
    }

    const token = generateOpaqueToken();
    const code = generateRegistrationCode();
    await tx.insert(registrations).values({
      eventId,
      participantId,
      registrationCode: code,
      status: "CONFIRMED",
      qrTokenHash: hashQrToken(token),
      qrTokenCiphertext: encryptQrToken(token),
    });

    return { outcome: "confirmed" as const, code };
  });
}

async function main() {
  const tag = Date.now().toString(36);
  const [testEvent] = await db
    .insert(events)
    .values({
      slug: `test-concurrency-${tag}`,
      title: `Concurrency Test ${tag}`,
      description: "Temporary test event",
      venue: "Test Room",
      capacity: 1,
      registrationOpen: new Date(Date.now() - 60_000),
      registrationClose: new Date(Date.now() + 600_000),
      status: "PUBLISHED",
    })
    .returning();

  const [p1] = await db
    .insert(profiles)
    .values({
      userId: `test-u1-${tag}`,
      name: "Test User 1",
      email: `test-u1-${tag}@example.com`,
      role: "PARTICIPANT",
    })
    .returning();

  const [p2] = await db
    .insert(profiles)
    .values({
      userId: `test-u2-${tag}`,
      name: "Test User 2",
      email: `test-u2-${tag}@example.com`,
      role: "PARTICIPANT",
    })
    .returning();

  try {
    // 1. Two simultaneous requests for the last seat (capacity = 1)
    const [res1, res2] = await Promise.all([
      attemptSeatRegistration(testEvent.id, p1.id),
      attemptSeatRegistration(testEvent.id, p2.id),
    ]);

    const outcomes = [res1.outcome, res2.outcome].sort();
    assert.deepEqual(
      outcomes,
      ["confirmed", "full"],
      `Expected 1 confirmed and 1 full, got ${JSON.stringify(outcomes)}`
    );

    // 2. Repeated request by winner returns existing pass
    const winnerId = res1.outcome === "confirmed" ? p1.id : p2.id;
    const repeat = await attemptSeatRegistration(testEvent.id, winnerId);
    assert.equal(repeat.outcome, "already_registered");

    // 3. Cancellation frees seat & clears QR hash
    await db
      .update(registrations)
      .set({ status: "CANCELLED", qrTokenHash: null, qrTokenCiphertext: null })
      .where(
        and(
          eq(registrations.eventId, testEvent.id),
          eq(registrations.participantId, winnerId)
        )
      );

    // 4. Other student can now claim the released seat
    const loserId = winnerId === p1.id ? p2.id : p1.id;
    const afterCancel = await attemptSeatRegistration(testEvent.id, loserId);
    assert.equal(afterCancel.outcome, "confirmed");

    // 5. Attendance unique constraint check
    const [winnerReg] = await db
      .select()
      .from(registrations)
      .where(
        and(
          eq(registrations.eventId, testEvent.id),
          eq(registrations.participantId, loserId)
        )
      );
    await db.insert(attendance).values({
      registrationId: winnerReg.id,
      checkedInByUserId: p1.id,
    });
    await assert.rejects(() =>
      db.insert(attendance).values({
        registrationId: winnerReg.id,
        checkedInByUserId: p1.id,
      })
    );

    // 6. Cross-account phone uniqueness check (profiles + institution_friends)
    const testPhone1 = `99887${Date.now().toString().slice(-5)}`;
    const testPhone2 = `99886${Date.now().toString().slice(-5)}`;
    await db
      .update(profiles)
      .set({ phone: testPhone1, phoneCanonical: testPhone1 })
      .where(eq(profiles.id, p1.id));

    await assert.rejects(() =>
      db
        .update(profiles)
        .set({ phone: testPhone1, phoneCanonical: testPhone1 })
        .where(eq(profiles.id, p2.id))
    );

    await db.insert(institutionFriends).values({
      participantId: p1.id,
      friendName: "Friend One",
      department: "CSE",
      year: "2nd Year",
      rollOrEmail: "24XX1A0599",
      phone: testPhone2,
      phoneCanonical: testPhone2,
    });

    await assert.rejects(() =>
      db.insert(institutionFriends).values({
        participantId: p2.id,
        friendName: "Friend Two",
        department: "ECE",
        year: "2nd Year",
        rollOrEmail: "24XX1A0499",
        phone: testPhone2,
        phoneCanonical: testPhone2,
      })
    );

    console.log("All live Neon DB transaction & concurrency assertions passed.");
  } finally {
    await db.delete(events).where(eq(events.id, testEvent.id));
    await db.delete(profiles).where(eq(profiles.id, p1.id));
    await db.delete(profiles).where(eq(profiles.id, p2.id));
    await pool.end();
  }
}

main().catch((err) => {
  console.error("DB transaction test failed:", err);
  process.exit(1);
});
