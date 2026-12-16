const COORDINATOR_SLOT_LABELS: Record<string, string> = {
  FACULTY: "Faculty Coordinator",
  STUDENT_1: "Student Co-Ordinator 1",
  STUDENT_2: "Student Co-Ordinator 2",
  ADMIN: "Admin",
};

/** Formats an internal coordinator slot code into a user-facing label. */
export function formatCoordinatorSlotLabel(slot: string): string {
  return COORDINATOR_SLOT_LABELS[slot] ?? slot;
}
