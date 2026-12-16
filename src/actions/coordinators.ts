"use server";

import { db } from "@/db";
import {
  profiles,
  events,
  eventCoordinators,
  type ProfileRole,
} from "@/db/schema";
import { getAuthorizedActor } from "@/lib/auth/permissions";
import { logAudit } from "@/lib/audit";
import { validateEventForPublication } from "./events";
import { and, eq, inArray, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { invalidatePublicProgramCache } from "@/lib/cache";

export type CoordinatorActionResult = {
  success?: boolean;
  error?: string;
  revertedToDraft?: boolean;
};

/**
 * Admin updates an existing account's approved role or active status.
 * Enforces publication invariants if disabling/demoting an assigned coordinator.
 */
export async function updateAccountRoleAndStatusAction(
  _prevState: CoordinatorActionResult | null,
  formData: FormData
): Promise<CoordinatorActionResult> {
  const actor = await getAuthorizedActor(["ADMIN"]);
  if (!actor) return { error: "Administrator privileges required." };

  const profileId = (formData.get("profileId") as string)?.trim();
  const role = formData.get("role") as ProfileRole;
  const isActive = formData.get("isActive") === "true";

  if (!profileId || !role) {
    return { error: "Profile and role are required." };
  }
  if (profileId === actor.user.id && (!isActive || role !== "ADMIN")) {
    return { error: "You cannot disable or demote your own administrator account." };
  }

  let revertedAny = false;

  await db.transaction(async (tx) => {
    await tx
      .update(profiles)
      .set({ role, isActive, updatedAt: new Date() })
      .where(eq(profiles.id, profileId));

    // Check any events where this account is currently assigned
    const affectedAssignments = await tx
      .select({ eventId: eventCoordinators.eventId })
      .from(eventCoordinators)
      .where(eq(eventCoordinators.userId, profileId));

    const affectedEventIds = Array.from(
      new Set(affectedAssignments.map((a) => a.eventId))
    );

    if (affectedEventIds.length > 0) {
      // Remove assignments if account is disabled or no longer holds a coordinator role
      if (!isActive || !["FACULTY_COORDINATOR", "STUDENT_COORDINATOR"].includes(role)) {
        await tx
          .delete(eventCoordinators)
          .where(eq(eventCoordinators.userId, profileId));
      }

      for (const evId of affectedEventIds) {
        const [ev] = await tx
          .select()
          .from(events)
          .where(eq(events.id, evId))
          .for("update");

        if (ev && ev.status === "PUBLISHED") {
          const check = await validateEventForPublication(tx, evId);
          if (!check.ok) {
            await tx
              .update(events)
              .set({ status: "DRAFT", updatedAt: new Date() })
              .where(eq(events.id, evId));
            revertedAny = true;
            await logAudit(
              {
                actorId: actor.user.id,
                action: "EVENT_REVERTED_TO_DRAFT_ON_ACCOUNT_CHANGE",
                targetType: "event",
                targetId: evId,
                metadata: { reason: check.reason, affectedProfileId: profileId },
              },
              tx
            );
          }
        }
      }
    }

    await logAudit(
      {
        actorId: actor.user.id,
        action: "PROFILE_ROLE_STATUS_UPDATED",
        targetType: "profile",
        targetId: profileId,
        metadata: { role, isActive },
      },
      tx
    );
  });

  revalidatePath("/admin/coordinators");
  revalidatePath("/admin/events");
  revalidatePath("/events");
  revalidatePath("/");
  invalidatePublicProgramCache();
  return { success: true, revertedToDraft: revertedAny };
}

/**
 * Atomically assigns or replaces coordinator staffing for an activity.
 * Locks the event row during updates; reverts PUBLISHED events to DRAFT if left incomplete.
 */
export async function assignEventCoordinatorsAction(
  _prevState: CoordinatorActionResult | null,
  formData: FormData
): Promise<CoordinatorActionResult> {
  const actor = await getAuthorizedActor(["ADMIN"]);
  if (!actor) return { error: "Administrator privileges required." };

  const eventId = (formData.get("eventId") as string)?.trim();
  const facultyUserId = (formData.get("facultyUserId") as string)?.trim() || "";
  const facultyDuty = (formData.get("facultyDuty") as string)?.trim() || "";
  const student1UserId = (formData.get("student1UserId") as string)?.trim() || "";
  const student1Duty = (formData.get("student1Duty") as string)?.trim() || "";
  const student2UserId = (formData.get("student2UserId") as string)?.trim() || "";
  const student2Duty = (formData.get("student2Duty") as string)?.trim() || "";

  if (!eventId) return { error: "Event ID is required." };

  const selectedIds = [facultyUserId, student1UserId, student2UserId].filter(Boolean);
  if (new Set(selectedIds).size !== selectedIds.length) {
    return { error: "All assigned coordinators must be distinct people." };
  }

  if (facultyUserId && !facultyDuty) {
    return { error: "Specify the Faculty Coordinator duty." };
  }
  if (student1UserId && !student1Duty) {
    return { error: "Specify Student Coordinator 1 duty." };
  }
  if (student2UserId && !student2Duty) {
    return { error: "Specify Student Coordinator 2 duty." };
  }
  if (student2UserId && !student1UserId) {
    return { error: "Assign Student Coordinator 1 before Student Coordinator 2." };
  }

  const outcome = await db.transaction(async (tx): Promise<CoordinatorActionResult> => {
    const [ev] = await tx
      .select()
      .from(events)
      .where(eq(events.id, eventId))
      .for("update");

    if (!ev) return { error: "Event not found." };

    if (selectedIds.length > 0) {
      const assignedProfiles = await tx
        .select()
        .from(profiles)
        .where(inArray(profiles.id, selectedIds));

      const byId = new Map(assignedProfiles.map((p) => [p.id, p]));

      if (facultyUserId) {
        const p = byId.get(facultyUserId);
        if (!p || !p.isActive || p.role !== "FACULTY_COORDINATOR") {
          return { error: "Selected faculty must be an active approved FACULTY_COORDINATOR." };
        }
      }
      for (const sId of [student1UserId, student2UserId].filter(Boolean)) {
        const p = byId.get(sId);
        if (!p || !p.isActive || p.role !== "STUDENT_COORDINATOR") {
          return { error: "Selected student must be an active approved STUDENT_COORDINATOR." };
        }
      }

      const conflicts = await tx
        .select({
          name: profiles.name,
          eventTitle: events.title,
        })
        .from(eventCoordinators)
        .innerJoin(profiles, eq(eventCoordinators.userId, profiles.id))
        .innerJoin(events, eq(eventCoordinators.eventId, events.id))
        .where(
          and(
            ne(eventCoordinators.eventId, eventId),
            inArray(eventCoordinators.userId, selectedIds)
          )
        );

      if (conflicts.length > 0) {
        const details = conflicts
          .map((c) => `${c.name} (${c.eventTitle})`)
          .join(", ");
        return {
          error: `Coordinator already assigned to another activity: ${details}.`,
        };
      }
    }

    // Replace slot assignments atomically
    await tx
      .delete(eventCoordinators)
      .where(eq(eventCoordinators.eventId, eventId));

    const rowsToInsert: Array<typeof eventCoordinators.$inferInsert> = [];
    if (facultyUserId) {
      rowsToInsert.push({
        eventId,
        userId: facultyUserId,
        slot: "FACULTY",
        duty: facultyDuty,
      });
    }
    if (student1UserId) {
      rowsToInsert.push({
        eventId,
        userId: student1UserId,
        slot: "STUDENT_1",
        duty: student1Duty,
      });
    }
    if (student2UserId) {
      rowsToInsert.push({
        eventId,
        userId: student2UserId,
        slot: "STUDENT_2",
        duty: student2Duty,
      });
    }

    if (rowsToInsert.length > 0) {
      await tx.insert(eventCoordinators).values(rowsToInsert);
    }

    let revertedToDraft = false;
    if (ev.status === "PUBLISHED") {
      const check = await validateEventForPublication(tx, eventId);
      if (!check.ok) {
        await tx
          .update(events)
          .set({ status: "DRAFT", updatedAt: new Date() })
          .where(eq(events.id, eventId));
        revertedToDraft = true;
      }
    }

    await logAudit(
      {
        actorId: actor.user.id,
        action: "EVENT_COORDINATORS_UPDATED",
        targetType: "event",
        targetId: eventId,
        metadata: {
          facultyUserId: facultyUserId || null,
          student1UserId: student1UserId || null,
          student2UserId: student2UserId || null,
          revertedToDraft,
        },
      },
      tx
    );

    return { success: true, revertedToDraft };
  });

  if (outcome.success) {
    revalidatePath("/admin/coordinators");
    revalidatePath("/admin/events", "layout");
    revalidatePath("/admin/events");
    revalidatePath(`/admin/events/${eventId}`);
    revalidatePath("/coordinator");
    revalidatePath("/events");
    revalidatePath("/");
    invalidatePublicProgramCache();
  }
  return outcome;
}
