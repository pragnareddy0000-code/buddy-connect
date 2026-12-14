import { pgTable, text, timestamp, uniqueIndex, index } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { events } from "./events";
import { profiles } from "./profiles";

export const COORDINATOR_SLOTS = ["FACULTY", "STUDENT_1", "STUDENT_2"] as const;
export type CoordinatorSlot = (typeof COORDINATOR_SLOTS)[number];

export const eventCoordinators = pgTable(
  "event_coordinators",
  {
    id: text("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    eventId: text("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    slot: text("slot", { enum: COORDINATOR_SLOTS }).notNull(),
    duty: text("duty").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("event_coordinators_event_slot_uidx").on(
      table.eventId,
      table.slot
    ),
    uniqueIndex("event_coordinators_event_user_uidx").on(
      table.eventId,
      table.userId
    ),
    index("event_coordinators_user_idx").on(table.userId),
  ]
);

export type EventCoordinator = typeof eventCoordinators.$inferSelect;
export type NewEventCoordinator = typeof eventCoordinators.$inferInsert;
