"use server";

import { db } from "@/db";
import { events, schedules, eventCoordinators, profiles } from "@/db/schema";
import { getAuthorizedActor, authorizeEventCoordinator } from "@/lib/auth/permissions";
import { parseISTDateTimeLocal } from "@/lib/date";
import { logAudit } from "@/lib/audit";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export type EventActionResult = {
  success?: boolean;
  error?: string;
  eventId?: string;
};

function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

type TxClient = Parameters<Parameters<typeof db.transaction>[0]>[0];

export async function validateEventForPublication(
  tx: TxClient,
  eventId: string
): Promise<{ ok: true } | { ok: false; reason: string }> {
  const [ev] = await tx
    .select()
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);

  if (!ev) return { ok: false, reason: "Event not found." };
  if (!ev.title.trim() || !ev.description.trim() || !ev.venue.trim()) {
    return { ok: false, reason: "Title, description, and venue are required before publishing." };
  }
  if (ev.capacity < 1) {
    return { ok: false, reason: "Capacity must be at least 1 seat." };
  }
  if (ev.registrationClose <= ev.registrationOpen) {
    return { ok: false, reason: "Registration close time must be after open time." };
  }

  const eventScheds = await tx
    .select()
    .from(schedules)
    .where(eq(schedules.eventId, eventId));
  if (eventScheds.length === 0) {
    return { ok: false, reason: "Add at least one IST schedule slot before publishing." };
  }

  const assignments = await tx
    .select({
      slot: eventCoordinators.slot,
      userId: eventCoordinators.userId,
      duty: eventCoordinators.duty,
      role: profiles.role,
      isActive: profiles.isActive,
      name: profiles.name,
    })
    .from(eventCoordinators)
    .innerJoin(profiles, eq(eventCoordinators.userId, profiles.id))
    .where(eq(eventCoordinators.eventId, eventId));

  const userIds = new Set(assignments.map((a) => a.userId));
  if (userIds.size !== assignments.length) {
    return { ok: false, reason: "Each coordinator slot must be assigned to a distinct person." };
  }

  const faculty = assignments.filter((a) => a.slot === "FACULTY");
  if (faculty.length !== 1) {
    return { ok: false, reason: "Exactly one Faculty Coordinator must be assigned before publishing." };
  }
  if (!faculty[0].isActive || faculty[0].role !== "FACULTY_COORDINATOR") {
    return {
      ok: false,
      reason: `Faculty slot (${faculty[0].name}) requires an active approved FACULTY_COORDINATOR account.`,
    };
  }
  if (!faculty[0].duty.trim()) {
    return { ok: false, reason: "Faculty coordinator duty cannot be empty." };
  }

  const students = assignments.filter(
    (a) => a.slot === "STUDENT_1" || a.slot === "STUDENT_2"
  );
  if (students.length < 1 || students.length > 2) {
    return {
      ok: false,
      reason: "Assign one or two Student Coordinators before publishing.",
    };
  }
  for (const st of students) {
    if (!st.isActive || st.role !== "STUDENT_COORDINATOR") {
      return {
        ok: false,
        reason: `Student slot (${st.name}) requires an active approved STUDENT_COORDINATOR account.`,
      };
    }
    if (!st.duty.trim()) {
      return { ok: false, reason: `Duty is required for student coordinator ${st.name}.` };
    }
  }

  return { ok: true };
}

export async function createEventAction(
  _prevState: EventActionResult | null,
  formData: FormData
): Promise<EventActionResult> {
  const actor = await getAuthorizedActor(["ADMIN"]);
  if (!actor) return { error: "Administrator privileges required." };

  const title = (formData.get("title") as string)?.trim() || "";
  const description = (formData.get("description") as string)?.trim() || "";
  const venue = (formData.get("venue") as string)?.trim() || "";
  const directions = (formData.get("directions") as string)?.trim() || null;
  const accessibilityInfo = (formData.get("accessibilityInfo") as string)?.trim() || null;
  const capacity = parseInt((formData.get("capacity") as string) || "50", 10);
  const posterUrl = (formData.get("posterUrl") as string)?.trim() || null;
  const remoteMeetingUrl = (formData.get("remoteMeetingUrl") as string)?.trim() || null;
  const speakerInfo = (formData.get("speakerInfo") as string)?.trim() || null;
  const speakerApproved = formData.get("speakerApproved") === "on";
  const sortOrder = parseInt((formData.get("sortOrder") as string) || "10", 10);

  const registrationOpen = parseISTDateTimeLocal(formData.get("registrationOpen") as string);
  const registrationClose = parseISTDateTimeLocal(formData.get("registrationClose") as string);
  const slotStart = parseISTDateTimeLocal(formData.get("startTime") as string);
  const slotEnd = parseISTDateTimeLocal(formData.get("endTime") as string);
  const sessionLabel = (formData.get("sessionLabel") as string)?.trim() || "Main Session";

  if (!title || !description || !venue || !registrationOpen || !registrationClose) {
    return { error: "Title, description, venue, and registration window are required." };
  }
  if (isNaN(capacity) || capacity < 1) {
    return { error: "Capacity must be at least 1 seat." };
  }
  if (registrationClose <= registrationOpen) {
    return { error: "Registration close time must be after open time." };
  }

  const baseSlug = generateSlug(title) || "activity";
  const slug = `${baseSlug}-${Date.now().toString(36)}`;

  let createdId = "";
  await db.transaction(async (tx) => {
    const [inserted] = await tx
      .insert(events)
      .values({
        title,
        slug,
        description,
        venue,
        directions,
        accessibilityInfo,
        capacity,
        posterUrl,
        remoteMeetingUrl,
        speakerInfo,
        speakerApproved,
        registrationOpen,
        registrationClose,
        status: "DRAFT", // Always start as DRAFT until coordinator staffing is assigned
        sortOrder: isNaN(sortOrder) ? 10 : sortOrder,
      })
      .returning();

    createdId = inserted.id;

    if (slotStart && slotEnd && slotEnd > slotStart) {
      await tx.insert(schedules).values({
        eventId: inserted.id,
        venue,
        startTime: slotStart,
        endTime: slotEnd,
        sessionLabel,
      });
    }

    await logAudit(
      {
        actorId: actor.user.id,
        action: "EVENT_CREATED",
        targetType: "event",
        targetId: inserted.id,
        metadata: { title, status: "DRAFT" },
      },
      tx
    );
  });

  revalidatePath("/admin/events");
  redirect(`/admin/events/${createdId}`);
}

export async function updateEventAction(
  _prevState: EventActionResult | null,
  formData: FormData
): Promise<EventActionResult> {
  const id = (formData.get("id") as string)?.trim();
  if (!id) return { error: "Missing event ID." };

  const authz = await authorizeEventCoordinator(id, { facultyOnly: true });
  if (!authz) {
    return { error: "Only an Admin or the assigned Faculty Coordinator can edit this activity." };
  }

  const isAdmin = authz.slot === "ADMIN";
  const title = (formData.get("title") as string)?.trim() || "";
  const description = (formData.get("description") as string)?.trim() || "";
  const venue = (formData.get("venue") as string)?.trim() || "";
  const directions = (formData.get("directions") as string)?.trim() || null;
  const accessibilityInfo = (formData.get("accessibilityInfo") as string)?.trim() || null;
  const posterUrl = (formData.get("posterUrl") as string)?.trim() || null;
  const remoteMeetingUrl = (formData.get("remoteMeetingUrl") as string)?.trim() || null;
  const speakerInfo = (formData.get("speakerInfo") as string)?.trim() || null;
  const speakerApproved = formData.get("speakerApproved") === "on";

  if (!title || !description || !venue) {
    return { error: "Title, description, and venue are required." };
  }

  const updateFields: Partial<typeof events.$inferInsert> = {
    title,
    description,
    venue,
    directions,
    accessibilityInfo,
    speakerInfo,
    speakerApproved,
    updatedAt: new Date(),
  };

  if (isAdmin) {
    const capacity = parseInt((formData.get("capacity") as string) || "50", 10);
    const sortOrder = parseInt((formData.get("sortOrder") as string) || "0", 10);
    const registrationOpen = parseISTDateTimeLocal(formData.get("registrationOpen") as string);
    const registrationClose = parseISTDateTimeLocal(formData.get("registrationClose") as string);

    if (isNaN(capacity) || capacity < 1) {
      return { error: "Capacity must be at least 1 seat." };
    }
    if (!registrationOpen || !registrationClose || registrationClose <= registrationOpen) {
      return { error: "Provide a valid registration window." };
    }

    updateFields.capacity = capacity;
    updateFields.sortOrder = isNaN(sortOrder) ? 0 : sortOrder;
    updateFields.registrationOpen = registrationOpen;
    updateFields.registrationClose = registrationClose;
    updateFields.posterUrl = posterUrl;
    updateFields.remoteMeetingUrl = remoteMeetingUrl;
  }

  await db.transaction(async (tx) => {
    await tx.update(events).set(updateFields).where(eq(events.id, id));
    await logAudit(
      {
        actorId: authz.user.id,
        action: "EVENT_UPDATED",
        targetType: "event",
        targetId: id,
        metadata: { actorSlot: authz.slot },
      },
      tx
    );
  });

  revalidatePath("/admin/events");
  revalidatePath(`/admin/events/${id}`);
  revalidatePath(`/coordinator/events/${id}`);
  revalidatePath("/events");
  revalidatePath("/");

  if (isAdmin) {
    redirect(`/admin/events/${id}`);
  }
  return { success: true };
}

export async function setEventStatusAction(
  eventId: string,
  targetStatus: "DRAFT" | "PUBLISHED" | "COMPLETED"
): Promise<{ success?: boolean; error?: string }> {
  const actor = await getAuthorizedActor(["ADMIN"]);
  if (!actor) return { error: "Administrator privileges required." };

  const result = await db.transaction(async (tx) => {
    // Lock event row to serialize against concurrent coordinator edits
    await tx.select().from(events).where(eq(events.id, eventId)).for("update");

    if (targetStatus === "PUBLISHED") {
      const check = await validateEventForPublication(tx, eventId);
      if (!check.ok) {
        return { error: check.reason };
      }
    }

    await tx
      .update(events)
      .set({ status: targetStatus, updatedAt: new Date() })
      .where(eq(events.id, eventId));

    await logAudit(
      {
        actorId: actor.user.id,
        action: `EVENT_STATUS_${targetStatus}`,
        targetType: "event",
        targetId: eventId,
      },
      tx
    );

    return { success: true };
  });

  if (result.success) {
    revalidatePath("/admin/events");
    revalidatePath(`/admin/events/${eventId}`);
    revalidatePath("/events");
    revalidatePath("/schedule");
    revalidatePath("/");
  }
  return result;
}

export async function deleteEventAction(
  eventId: string
): Promise<{ success?: boolean; error?: string }> {
  const actor = await getAuthorizedActor(["ADMIN"]);
  if (!actor) return { error: "Administrator privileges required." };

  await db.transaction(async (tx) => {
    await tx.delete(events).where(eq(events.id, eventId));
    await logAudit(
      {
        actorId: actor.user.id,
        action: "EVENT_DELETED",
        targetType: "event",
        targetId: eventId,
      },
      tx
    );
  });

  revalidatePath("/admin/events");
  revalidatePath("/events");
  revalidatePath("/schedule");
  revalidatePath("/");
  return { success: true };
}
