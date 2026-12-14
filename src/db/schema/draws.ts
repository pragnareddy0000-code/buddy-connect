import {
  pgTable,
  text,
  integer,
  boolean,
  doublePrecision,
  timestamp,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { events } from "./events";
import { profiles } from "./profiles";

export const DRAW_SCOPES = ["PROGRAM_WIDE", "EVENT"] as const;
export type DrawScope = (typeof DRAW_SCOPES)[number];

export const DRAW_RESULT_STATUSES = ["SELECTED", "REPLACED"] as const;
export type DrawResultStatus = (typeof DRAW_RESULT_STATUSES)[number];

export const drawSeries = pgTable("draw_series", {
  id: text("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  scope: text("scope", { enum: DRAW_SCOPES }).notNull(),
  eventId: text("event_id").references(() => events.id, {
    onDelete: "set null",
  }),
  campusLat: doublePrecision("campus_lat").notNull(),
  campusLng: doublePrecision("campus_lng").notNull(),
  minDistanceKm: doublePrecision("min_distance_km").notNull(),
  cutoffAt: timestamp("cutoff_at", { withTimezone: true }).notNull(),
  checkedInOnly: boolean("checked_in_only").default(false).notNull(),
  ruleSummary: text("rule_summary"),
  isPublicRuleVisible: boolean("is_public_rule_visible")
    .default(false)
    .notNull(),
  createdById: text("created_by_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "restrict" }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const draws = pgTable(
  "draws",
  {
    id: text("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    seriesId: text("series_id")
      .notNull()
      .references(() => drawSeries.id, { onDelete: "cascade" }),
    requestId: text("request_id").notNull().unique(),
    requestedCount: integer("requested_count").notNull(),
    eligibleCount: integer("eligible_count").notNull(),
    excludedSummary: text("excluded_summary").notNull(),
    adminId: text("admin_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "restrict" }),
    runAt: timestamp("run_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("draws_series_idx").on(table.seriesId)]
);

export const drawCandidates = pgTable(
  "draw_candidates",
  {
    id: text("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    drawId: text("draw_id")
      .notNull()
      .references(() => draws.id, { onDelete: "cascade" }),
    participantId: text("participant_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    eligibilitySnapshot: text("eligibility_snapshot").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("draw_candidates_draw_participant_uidx").on(
      table.drawId,
      table.participantId
    ),
  ]
);

export const drawResults = pgTable(
  "draw_results",
  {
    id: text("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    seriesId: text("series_id")
      .notNull()
      .references(() => drawSeries.id, { onDelete: "cascade" }),
    drawId: text("draw_id")
      .notNull()
      .references(() => draws.id, { onDelete: "cascade" }),
    participantId: text("participant_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    registrationCode: text("registration_code").notNull(),
    selectionOrder: integer("selection_order").notNull(),
    status: text("status", { enum: DRAW_RESULT_STATUSES })
      .default("SELECTED")
      .notNull(),
    replacementReason: text("replacement_reason"),
    replacedByResultId: text("replaced_by_result_id"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("draw_results_series_participant_uidx").on(
      table.seriesId,
      table.participantId
    ),
    index("draw_results_draw_idx").on(table.drawId),
  ]
);

export type DrawSeries = typeof drawSeries.$inferSelect;
export type Draw = typeof draws.$inferSelect;
export type DrawCandidate = typeof drawCandidates.$inferSelect;
export type DrawResult = typeof drawResults.$inferSelect;
