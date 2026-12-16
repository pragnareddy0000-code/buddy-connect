import { pgTable, text, timestamp, index } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { profiles } from "./profiles";

export const institutionFriends = pgTable(
  "institution_friends",
  {
    id: text("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    participantId: text("participant_id")
      .notNull()
      .unique()
      .references(() => profiles.id, { onDelete: "cascade" }),
    friendName: text("friend_name").notNull(),
    department: text("department").notNull(),
    year: text("year").notNull(),
    rollOrEmail: text("roll_or_email"),
    phone: text("phone"),
    phoneCanonical: text("phone_canonical").unique(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("institution_friends_participant_idx").on(table.participantId)]
);

export type InstitutionFriend = typeof institutionFriends.$inferSelect;
export type NewInstitutionFriend = typeof institutionFriends.$inferInsert;
