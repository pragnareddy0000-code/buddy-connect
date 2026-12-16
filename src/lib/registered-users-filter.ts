import type { RegisteredUserRecord } from "@/db/queries/dashboard";

export type RegisteredUsersFilterOption =
  | "ALL"
  | "PROFILE_COMPLETE"
  | "PROFILE_INCOMPLETE"
  | "WITH_FRIEND"
  | "NO_FRIEND"
  | "WITH_ACTIVITIES";

export function filterRegisteredUsers(
  users: RegisteredUserRecord[],
  query: string,
  filter: RegisteredUsersFilterOption
): RegisteredUserRecord[] {
  const q = query.trim().toLowerCase();

  return users.filter((u) => {
    if (filter === "PROFILE_COMPLETE" && !u.profileCompleted) return false;
    if (filter === "PROFILE_INCOMPLETE" && u.profileCompleted) return false;
    if (filter === "WITH_FRIEND" && !u.friend) return false;
    if (filter === "NO_FRIEND" && u.friend) return false;
    if (
      filter === "WITH_ACTIVITIES" &&
      !u.activities.some((a) => a.status === "CONFIRMED")
    ) {
      return false;
    }

    if (!q) return true;

    const haystack = [
      u.name,
      u.email,
      u.phone,
      u.institution,
      u.department,
      u.year,
      u.friend?.friendName,
      u.friend?.phone,
      u.friend?.department,
      u.friend?.year,
      u.friend?.rollOrEmail,
      ...u.activities.map((a) => a.eventTitle),
      ...u.activities.map((a) => a.registrationCode),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return haystack.includes(q);
  });
}
