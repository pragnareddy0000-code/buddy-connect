import { pgTable, text, integer, boolean, timestamp, index } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { events } from "./events";
import { profiles } from "./profiles";
import { registrations } from "./registrations";

export const PUBLICATION_STATUSES = ["PENDING", "APPROVED", "REJECTED"] as const;
export type PublicationStatus = (typeof PUBLICATION_STATUSES)[number];

export const MEDIA_TYPES = ["PHOTO", "VIDEO", "POSTER"] as const;
export type MediaType = (typeof MEDIA_TYPES)[number];

export const media = pgTable(
  "media",
  {
    id: text("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    eventId: text("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    uploadedById: text("uploaded_by_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    mediaType: text("media_type", { enum: MEDIA_TYPES }).notNull(),
    objectKey: text("object_key"),
    externalUrl: text("external_url"),
    consentConfirmed: boolean("consent_confirmed").default(false).notNull(),
    status: text("status", { enum: PUBLICATION_STATUSES })
      .default("PENDING")
      .notNull(),
    approvedById: text("approved_by_id").references(() => profiles.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("media_status_idx").on(table.status)]
);

export const achievements = pgTable(
  "achievements",
  {
    id: text("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    eventId: text("event_id").references(() => events.id, {
      onDelete: "set null",
    }),
    participantId: text("participant_id").references(() => profiles.id, {
      onDelete: "set null",
    }),
    studentName: text("student_name").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    objectKey: text("object_key"),
    consentConfirmed: boolean("consent_confirmed").default(false).notNull(),
    status: text("status", { enum: PUBLICATION_STATUSES })
      .default("PENDING")
      .notNull(),
    approvedById: text("approved_by_id").references(() => profiles.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("achievements_status_idx").on(table.status)]
);

export const results = pgTable(
  "results",
  {
    id: text("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    eventId: text("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    participantId: text("participant_id").references(() => profiles.id, {
      onDelete: "set null",
    }),
    registrationId: text("registration_id").references(() => registrations.id, {
      onDelete: "set null",
    }),
    teamOrLabel: text("team_or_label"),
    position: integer("position").notNull(),
    score: text("score"),
    remarks: text("remarks"),
    status: text("status", { enum: PUBLICATION_STATUSES })
      .default("PENDING")
      .notNull(),
    approvedById: text("approved_by_id").references(() => profiles.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("results_event_status_idx").on(table.eventId, table.status)]
);

export type MediaItem = typeof media.$inferSelect;
export type Achievement = typeof achievements.$inferSelect;
export type GameResult = typeof results.$inferSelect;
