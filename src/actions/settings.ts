"use server";

import { db } from "@/db";
import { programSettings, travelOrigins } from "@/db/schema";
import { getAuthorizedActor } from "@/lib/auth/permissions";
import { parseISTDateTimeLocal } from "@/lib/date";
import { logAudit } from "@/lib/audit";
import { revalidatePath } from "next/cache";
import { invalidatePublicProgramCache } from "@/lib/cache";

export async function updateProgramSettingsAction(
  _prevState: { success?: boolean; error?: string; message?: string } | null,
  formData: FormData
) {
  const actor = await getAuthorizedActor(["ADMIN"]);
  if (!actor) return { error: "Administrator privileges required." };

  const campusName = (formData.get("campusName") as string)?.trim() || "";
  const campusAddress = (formData.get("campusAddress") as string)?.trim() || null;
  const campusDirections = (formData.get("campusDirections") as string)?.trim() || null;
  const campusLat = parseFloat(formData.get("campusLat") as string);
  const campusLng = parseFloat(formData.get("campusLng") as string);
  const campusConfirmed = formData.get("campusConfirmed") === "on";
  const certificatesEnabled = formData.get("certificatesEnabled") === "on";
  const retentionDate = parseISTDateTimeLocal(
    formData.get("originRetentionDeleteAt") as string
  );

  if (!campusName || isNaN(campusLat) || isNaN(campusLng)) {
    return { error: "Campus name, latitude, and longitude are required." };
  }

  await db.transaction(async (tx) => {
    await tx
      .insert(programSettings)
      .values({
        id: "default",
        programName: "Buddy Connect 2026",
        campusName,
        campusAddress,
        campusDirections,
        campusLat,
        campusLng,
        campusConfirmed,
        certificatesEnabled,
        originRetentionDeleteAt: retentionDate,
        updatedById: actor.user.id,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: programSettings.id,
        set: {
          campusName,
          campusAddress,
          campusDirections,
          campusLat,
          campusLng,
          campusConfirmed,
          certificatesEnabled,
          originRetentionDeleteAt: retentionDate,
          updatedById: actor.user.id,
          updatedAt: new Date(),
        },
      });

    if (retentionDate) {
      await tx
        .update(travelOrigins)
        .set({ deleteAfter: retentionDate, updatedAt: new Date() });
    }

    await logAudit(
      {
        actorId: actor.user.id,
        action: "PROGRAM_SETTINGS_UPDATED",
        targetType: "program_settings",
        targetId: "default",
        metadata: { campusConfirmed, certificatesEnabled },
      },
      tx
    );
  });

  revalidatePath("/admin/settings");
  revalidatePath("/admin/random-picker");
  revalidatePath("/admin/certificates");
  revalidatePath("/");
  invalidatePublicProgramCache();
  return { success: true, message: "Program settings saved." };
}
