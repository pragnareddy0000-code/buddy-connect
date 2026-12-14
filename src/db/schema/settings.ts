import { pgTable, text, boolean, doublePrecision, timestamp } from "drizzle-orm/pg-core";
import { profiles } from "./profiles";

export const programSettings = pgTable("program_settings", {
  id: text("id").primaryKey().default("default"),
  programName: text("program_name").default("Buddy Connect 2026").notNull(),
  campusName: text("campus_name").default("Main Campus").notNull(),
  campusAddress: text("campus_address"),
  campusDirections: text("campus_directions"),
  campusLat: doublePrecision("campus_lat"),
  campusLng: doublePrecision("campus_lng"),
  campusConfirmed: boolean("campus_confirmed").default(false).notNull(),
  certificatesEnabled: boolean("certificates_enabled").default(false).notNull(),
  originRetentionDeleteAt: timestamp("origin_retention_delete_at", {
    withTimezone: true,
  }),
  updatedById: text("updated_by_id").references(() => profiles.id, {
    onDelete: "set null",
  }),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export type ProgramSettings = typeof programSettings.$inferSelect;
export type NewProgramSettings = typeof programSettings.$inferInsert;
