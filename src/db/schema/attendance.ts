import { pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { registrations } from "./registrations";
import { profiles } from "./profiles";

export const attendance = pgTable("attendance", {
  id: text("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  registrationId: text("registration_id")
    .notNull()
    .unique()
    .references(() => registrations.id, { onDelete: "cascade" }),
  checkedInAt: timestamp("checked_in_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  checkedInByUserId: text("checked_in_by_user_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "restrict" }),
});

export type Attendance = typeof attendance.$inferSelect;
export type NewAttendance = typeof attendance.$inferInsert;
