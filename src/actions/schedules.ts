"use server";

import { db } from "@/db";
import { schedules, events } from "@/db/schema";
import { authorizeEventCoordinator, getAuthorizedActor } from "@/lib/auth/permissions";
import { parseISTDateTimeLocal, intervalsOverlap, formatISTTime } from "@/lib/date";
import { logAudit } from "@/lib/audit";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { invalidatePublicProgramCache } from "@/lib/cache";

export type ScheduleActionResult = {
  success?: boolean;
  error?: string;
  warning?: string;
};

export async function createScheduleAction(
  _prevState: ScheduleActionResult | null,
  formData: FormData
): Promise<ScheduleActionResult> {
  const eventId = (formData.get("eventId") as string)?.trim();
  const venue = (formData.get("venue") as string)?.trim();
  const sessionLabel = (formData.get("sessionLabel") as string)?.trim() || "Main Session";
  const startTime = parseISTDateTimeLocal(formData.get("startTime") as string);
  const endTime = parseISTDateTimeLocal(formData.get("endTime") as string);

  if (!eventId || !venue || !startTime || !endTime) {
    return { error: "Provide activity, venue, and valid IST start/end times." };
  }
  if (endTime <= startTime) {
    return { error: "End time must be after start time." };
  }

  const authz = await authorizeEventCoordinator(eventId, { facultyOnly: true });
  if (!authz) {
    return { error: "Only Admins or the assigned Faculty Coordinator can manage schedules." };
  }

  // Check venue conflicts across all schedules
  const allSchedules = await db
    .select({
      id: schedules.id,
      venue: schedules.venue,
      startTime: schedules.startTime,
      endTime: schedules.endTime,
      eventTitle: events.title,
    })
    .from(schedules)
    .innerJoin(events, eq(schedules.eventId, events.id));

  const venueConflicts = allSchedules.filter(
    (s) =>
      s.venue.toLowerCase().trim() === venue.toLowerCase() &&
      intervalsOverlap(s.startTime, s.endTime, startTime, endTime)
  );

  await db.transaction(async (tx) => {
    const [inserted] = await tx
      .insert(schedules)
      .values({
        eventId,
        venue,
        startTime,
        endTime,
        sessionLabel,
      })
      .returning();

    await logAudit(
      {
        actorId: authz.user.id,
        action: "SCHEDULE_CREATED",
        targetType: "schedule",
        targetId: inserted.id,
        metadata: { eventId, venue, startTime, endTime },
      },
      tx
    );
  });

  revalidatePath("/admin/schedule");
  revalidatePath("/admin/events");
  revalidatePath(`/admin/events/${eventId}`);
  revalidatePath("/schedule");
  revalidatePath("/");
  invalidatePublicProgramCache();

  if (venueConflicts.length > 0) {
    const first = venueConflicts[0];
    return {
      success: true,
      warning: `Schedule saved, but note a venue overlap at ${venue} with "${first.eventTitle}" (${formatISTTime(first.startTime)}–${formatISTTime(first.endTime)}).`,
    };
  }

  return { success: true };
}

export async function deleteScheduleAction(
  scheduleId: string
): Promise<{ success?: boolean; error?: string }> {
  const actor = await getAuthorizedActor(["ADMIN", "FACULTY_COORDINATOR"]);
  if (!actor) return { error: "Unauthorized." };

  const [existing] = await db
    .select()
    .from(schedules)
    .where(eq(schedules.id, scheduleId))
    .limit(1);

  if (!existing) return { error: "Schedule slot not found." };

  const authz = await authorizeEventCoordinator(existing.eventId, { facultyOnly: true });
  if (!authz) return { error: "Not authorized to modify this activity schedule." };

  await db.transaction(async (tx) => {
    await tx.delete(schedules).where(eq(schedules.id, scheduleId));
    await logAudit(
      {
        actorId: authz.user.id,
        action: "SCHEDULE_DELETED",
        targetType: "schedule",
        targetId: scheduleId,
        metadata: { eventId: existing.eventId },
      },
      tx
    );
  });

  revalidatePath("/admin/schedule");
  revalidatePath("/admin/events");
  revalidatePath(`/admin/events/${existing.eventId}`);
  revalidatePath("/schedule");
  invalidatePublicProgramCache();
  return { success: true };
}
