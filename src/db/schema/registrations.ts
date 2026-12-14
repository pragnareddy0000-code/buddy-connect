import { pgTable, text, timestamp, uniqueIndex, index } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { events } from "./events";
import { profiles } from "./profiles";

export const REGISTRATION_STATUSES = ["CONFIRMED", "CANCELLED"] as const;
export type RegistrationStatus = (typeof REGISTRATION_STATUSES)[number];

export const registrations = pgTable(
  "registrations",
  {
    id: text("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    eventId: text("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    participantId: text("participant_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    registrationCode: text("registration_code").notNull().unique(),
    status: text("status", { enum: REGISTRATION_STATUSES })
      .default("CONFIRMED")
      .notNull(),
    qrTokenHash: text("qr_token_hash").unique(),
    qrTokenCiphertext: text("qr_token_ciphertext"),
    confirmedAt: timestamp("confirmed_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("registrations_event_participant_uidx").on(
      table.eventId,
      table.participantId
    ),
    index("registrations_event_status_idx").on(table.eventId, table.status),
    index("registrations_participant_idx").on(table.participantId),
  ]
);

export type Registration = typeof registrations.$inferSelect;
export type NewRegistration = typeof registrations.$inferInsert;
