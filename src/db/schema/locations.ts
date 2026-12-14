import {
  pgTable,
  text,
  boolean,
  doublePrecision,
  timestamp,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { profiles } from "./profiles";

export const ORIGIN_REVIEW_STATUSES = [
  "UNRESOLVED",
  "VERIFIED",
  "AMBIGUOUS",
  "DECLINED",
] as const;
export type OriginReviewStatus = (typeof ORIGIN_REVIEW_STATUSES)[number];

export const localities = pgTable(
  "localities",
  {
    id: text("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    name: text("name").notNull(),
    normalizedName: text("normalized_name").notNull(),
    state: text("state").notNull(),
    pinCode: text("pin_code"),
    latitude: doublePrecision("latitude").notNull(),
    longitude: doublePrecision("longitude").notNull(),
    source: text("source").default("admin").notNull(),
    isReviewed: boolean("is_reviewed").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("localities_name_state_idx").on(table.normalizedName, table.state),
    index("localities_pin_idx").on(table.pinCode),
  ]
);

export const travelOrigins = pgTable(
  "travel_origins",
  {
    id: text("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    participantId: text("participant_id")
      .notNull()
      .unique()
      .references(() => profiles.id, { onDelete: "cascade" }),
    optedIn: boolean("opted_in").default(false).notNull(),
    town: text("town"),
    state: text("state"),
    pinCode: text("pin_code"),
    localityId: text("locality_id").references(() => localities.id, {
      onDelete: "set null",
    }),
    consentAt: timestamp("consent_at", { withTimezone: true }),
    reviewStatus: text("review_status", { enum: ORIGIN_REVIEW_STATUSES })
      .default("UNRESOLVED")
      .notNull(),
    reviewNote: text("review_note"),
    calculatedDistanceKm: doublePrecision("calculated_distance_km"),
    deleteAfter: timestamp("delete_after", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("travel_origins_status_idx").on(table.reviewStatus)]
);

export type Locality = typeof localities.$inferSelect;
export type NewLocality = typeof localities.$inferInsert;
export type TravelOrigin = typeof travelOrigins.$inferSelect;
export type NewTravelOrigin = typeof travelOrigins.$inferInsert;
