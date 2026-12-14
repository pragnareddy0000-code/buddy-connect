import { pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { events } from "./events";
import { profiles } from "./profiles";
import { registrations } from "./registrations";

export const certificates = pgTable("certificates", {
  id: text("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  registrationId: text("registration_id")
    .notNull()
    .unique()
    .references(() => registrations.id, { onDelete: "cascade" }),
  eventId: text("event_id")
    .notNull()
    .references(() => events.id, { onDelete: "cascade" }),
  participantId: text("participant_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  recipientName: text("recipient_name").notNull(),
  institution: text("institution"),
  verificationCode: text("verification_code").notNull().unique(),
  storagePath: text("storage_path"),
  issuedAt: timestamp("issued_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export type Certificate = typeof certificates.$inferSelect;
export type NewCertificate = typeof certificates.$inferInsert;
