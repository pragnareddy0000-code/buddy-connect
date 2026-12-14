"use server";

import { db } from "@/db";
import { media, achievements, results } from "@/db/schema";
import { authorizeEventCoordinator, getAuthorizedActor } from "@/lib/auth/permissions";
import { logAudit } from "@/lib/audit";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export type ContentActionResult = {
  success?: boolean;
  error?: string;
  message?: string;
};

export async function submitEventMediaAction(
  _prevState: ContentActionResult | null,
  formData: FormData
): Promise<ContentActionResult> {
  const eventId = (formData.get("eventId") as string)?.trim();
  const title = (formData.get("title") as string)?.trim() || "";
  const mediaType = formData.get("mediaType") as "PHOTO" | "VIDEO" | "POSTER";
  const objectKey = (formData.get("objectKey") as string)?.trim() || null;
  const externalUrl = (formData.get("externalUrl") as string)?.trim() || null;
  const consentConfirmed = formData.get("consentConfirmed") === "on";

  if (!eventId || !title || !mediaType) {
    return { error: "Activity, title, and media type are required." };
  }
  if (!objectKey && !externalUrl) {
    return { error: "Upload a file or provide an approved media URL." };
  }
  if (!consentConfirmed) {
    return { error: "Participant consent confirmation is required before submitting media." };
  }

  const authz = await authorizeEventCoordinator(eventId);
  if (!authz) {
    return { error: "Only Admins or assigned coordinators for this activity can submit media." };
  }

  const isAdmin = authz.slot === "ADMIN";
  const initialStatus = isAdmin ? "APPROVED" : "PENDING";

  await db.transaction(async (tx) => {
    const [inserted] = await tx
      .insert(media)
      .values({
        eventId,
        uploadedById: authz.user.id,
        title,
        mediaType,
        objectKey,
        externalUrl,
        consentConfirmed,
        status: initialStatus,
        approvedById: isAdmin ? authz.user.id : null,
      })
      .returning();

    await logAudit(
      {
        actorId: authz.user.id,
        action: "MEDIA_SUBMITTED",
        targetType: "media",
        targetId: inserted.id,
        metadata: { eventId, status: initialStatus },
      },
      tx
    );
  });

  revalidatePath("/admin/gallery");
  revalidatePath(`/coordinator/events/${eventId}`);
  revalidatePath("/gallery");
  return {
    success: true,
    message: isAdmin
      ? "Media published to gallery."
      : "Media submitted privately and queued for admin approval.",
  };
}

export async function submitAchievementAction(
  _prevState: ContentActionResult | null,
  formData: FormData
): Promise<ContentActionResult> {
  const actor = await getAuthorizedActor([
    "ADMIN",
    "FACULTY_COORDINATOR",
    "STUDENT_COORDINATOR",
  ]);
  if (!actor) return { error: "Coordinator or Administrator access required." };

  const eventId = (formData.get("eventId") as string)?.trim() || null;
  if (eventId && actor.user.role !== "ADMIN") {
    const authz = await authorizeEventCoordinator(eventId);
    if (!authz) return { error: "You are not assigned to this activity." };
  }

  const studentName = (formData.get("studentName") as string)?.trim() || "";
  const title = (formData.get("title") as string)?.trim() || "";
  const description = (formData.get("description") as string)?.trim() || "";
  const consentConfirmed = formData.get("consentConfirmed") === "on";

  if (!studentName || !title || !description) {
    return { error: "Student name, title, and description are required." };
  }
  if (!consentConfirmed) {
    return { error: "Student consent confirmation is required." };
  }

  const isAdmin = actor.user.role === "ADMIN";

  await db.transaction(async (tx) => {
    const [inserted] = await tx
      .insert(achievements)
      .values({
        eventId,
        studentName,
        title,
        description,
        consentConfirmed,
        status: isAdmin ? "APPROVED" : "PENDING",
        approvedById: isAdmin ? actor.user.id : null,
      })
      .returning();

    await logAudit(
      {
        actorId: actor.user.id,
        action: "ACHIEVEMENT_SUBMITTED",
        targetType: "achievement",
        targetId: inserted.id,
      },
      tx
    );
  });

  revalidatePath("/admin/gallery");
  revalidatePath("/gallery");
  return {
    success: true,
    message: isAdmin ? "Achievement published." : "Achievement queued for admin approval.",
  };
}

export async function submitGameResultAction(
  _prevState: ContentActionResult | null,
  formData: FormData
): Promise<ContentActionResult> {
  const eventId = (formData.get("eventId") as string)?.trim();
  const teamOrLabel = (formData.get("teamOrLabel") as string)?.trim() || "";
  const position = parseInt(formData.get("position") as string, 10);
  const score = (formData.get("score") as string)?.trim() || null;
  const remarks = (formData.get("remarks") as string)?.trim() || null;

  if (!eventId || !teamOrLabel || isNaN(position) || position < 1) {
    return { error: "Activity, participant/team label, and valid position (>= 1) are required." };
  }

  const authz = await authorizeEventCoordinator(eventId, { facultyOnly: true });
  if (!authz) {
    return { error: "Only Admins or the assigned Faculty Coordinator can submit game results." };
  }

  const isAdmin = authz.slot === "ADMIN";

  await db.transaction(async (tx) => {
    const [inserted] = await tx
      .insert(results)
      .values({
        eventId,
        teamOrLabel,
        position,
        score,
        remarks,
        status: isAdmin ? "APPROVED" : "PENDING",
        approvedById: isAdmin ? authz.user.id : null,
      })
      .returning();

    await logAudit(
      {
        actorId: authz.user.id,
        action: "GAME_RESULT_SUBMITTED",
        targetType: "result",
        targetId: inserted.id,
        metadata: { eventId, position },
      },
      tx
    );
  });

  revalidatePath("/admin/gallery");
  revalidatePath("/results");
  revalidatePath(`/coordinator/events/${eventId}`);
  return {
    success: true,
    message: isAdmin ? "Game result published." : "Game result submitted for admin approval.",
  };
}

export async function moderateContentAction(
  kind: "media" | "achievement" | "result",
  id: string,
  decision: "APPROVED" | "REJECTED"
): Promise<ContentActionResult> {
  const actor = await getAuthorizedActor(["ADMIN"]);
  if (!actor) return { error: "Administrator privileges required." };

  await db.transaction(async (tx) => {
    if (kind === "media") {
      await tx
        .update(media)
        .set({ status: decision, approvedById: actor.user.id, updatedAt: new Date() })
        .where(eq(media.id, id));
    } else if (kind === "achievement") {
      await tx
        .update(achievements)
        .set({ status: decision, approvedById: actor.user.id, updatedAt: new Date() })
        .where(eq(achievements.id, id));
    } else {
      await tx
        .update(results)
        .set({ status: decision, approvedById: actor.user.id, updatedAt: new Date() })
        .where(eq(results.id, id));
    }

    await logAudit(
      {
        actorId: actor.user.id,
        action: `CONTENT_${decision}`,
        targetType: kind,
        targetId: id,
      },
      tx
    );
  });

  revalidatePath("/admin/gallery");
  revalidatePath("/gallery");
  revalidatePath("/results");
  return { success: true };
}
