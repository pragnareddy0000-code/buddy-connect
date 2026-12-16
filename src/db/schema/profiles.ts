import { pgTable, text, boolean, timestamp } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const PROFILE_ROLES = [
  "PARTICIPANT",
  "STUDENT_COORDINATOR",
  "FACULTY_COORDINATOR",
  "ADMIN",
] as const;

export type ProfileRole = (typeof PROFILE_ROLES)[number];

export const profiles = pgTable("profiles", {
  id: text("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  userId: text("user_id").notNull().unique(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  institution: text("institution"),
  department: text("department"),
  year: text("year"),
  phone: text("phone"),
  phoneCanonical: text("phone_canonical").unique(),
  role: text("role", { enum: PROFILE_ROLES })
    .default("PARTICIPANT")
    .notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export type Profile = typeof profiles.$inferSelect;
export type NewProfile = typeof profiles.$inferInsert;
