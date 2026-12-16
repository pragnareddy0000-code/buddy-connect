"use server";

import { db } from "@/db";
import { profiles, registrations, attendance } from "@/db/schema";
import { getAuthorizedActor } from "@/lib/auth/permissions";
import { profileSchema } from "@/lib/validations/profile";
import { logAudit } from "@/lib/audit";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export async function adminCorrectParticipantAction(
  _prevState: { success?: boolean; error?: string } | null,
  formData: FormData
): Promise<{ success?: boolean; error?: string }> {
  const actor = await getAuthorizedActor(["ADMIN"]);
  if (!actor) return { error: "Administrator privileges required." };

  const profileId = (formData.get("profileId") as string)?.trim();
  if (!profileId) return { error: "Participant ID is required." };

  const parsed = profileSchema.safeParse({
    name: String(formData.get("name") ?? ""),
    institution: String(formData.get("institution") ?? ""),
    department: String(formData.get("department") ?? ""),
    year: String(formData.get("year") ?? ""),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Invalid participant fields." };
  }

  await db.transaction(async (tx) => {
    await tx
      .update(profiles)
      .set({
        name: parsed.data.name,
        institution: parsed.data.institution,
        department: parsed.data.department,
        year: parsed.data.year,
        updatedAt: new Date(),
      })
      .where(eq(profiles.id, profileId));

    await logAudit(
      {
        actorId: actor.user.id,
        action: "ADMIN_PARTICIPANT_CORRECTED",
        targetType: "profile",
        targetId: profileId,
      },
      tx
    );
  });

  revalidatePath("/admin/participants");
  return { success: true };
}

export async function adminCancelRegistrationAction(
  registrationId: string
): Promise<{ success?: boolean; error?: string }> {
  const actor = await getAuthorizedActor(["ADMIN"]);
  if (!actor) return { error: "Administrator privileges required." };

  const res = await db.transaction(async (tx) => {
    const [reg] = await tx
      .select()
      .from(registrations)
      .where(eq(registrations.id, registrationId))
      .for("update");

    if (!reg) return { error: "Registration not found." };

    const [att] = await tx
      .select()
      .from(attendance)
      .where(eq(attendance.registrationId, reg.id))
      .limit(1);

    if (att) {
      return { error: "Cannot cancel after attendance check-in." };
    }

    await tx
      .update(registrations)
      .set({
        status: "CANCELLED",
        cancelledAt: new Date(),
        qrTokenHash: null,
        qrTokenCiphertext: null,
        updatedAt: new Date(),
      })
      .where(eq(registrations.id, reg.id));

    await logAudit(
      {
        actorId: actor.user.id,
        action: "ADMIN_REGISTRATION_CANCELLED",
        targetType: "registration",
        targetId: reg.id,
        metadata: { eventId: reg.eventId },
      },
      tx
    );

    return { success: true };
  });

  if (res.success) {
    revalidatePath("/admin/participants");
    revalidatePath("/admin");
    revalidatePath("/admin/events");
    revalidatePath("/dashboard");
  }
  return res;
}
