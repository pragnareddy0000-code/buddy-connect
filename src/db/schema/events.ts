import { pgTable, text, integer, boolean, timestamp, index } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const EVENT_STATUSES = ["DRAFT", "PUBLISHED", "COMPLETED"] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];

export const events = pgTable(
  "events",
  {
    id: text("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    venue: text("venue").notNull(),
    directions: text("directions"),
    accessibilityInfo: text("accessibility_info"),
    capacity: integer("capacity").default(50).notNull(),
    posterUrl: text("poster_url"),
    posterKey: text("poster_key"),
    remoteMeetingUrl: text("remote_meeting_url"),
    speakerInfo: text("speaker_info"),
    speakerApproved: boolean("speaker_approved").default(false).notNull(),
    registrationOpen: timestamp("registration_open", {
      withTimezone: true,
    }).notNull(),
    registrationClose: timestamp("registration_close", {
      withTimezone: true,
    }).notNull(),
    status: text("status", { enum: EVENT_STATUSES })
      .default("DRAFT")
      .notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("events_status_idx").on(table.status)]
);

export type Event = typeof events.$inferSelect;
export type NewEvent = typeof events.$inferInsert;
