"use server";

import { getSession } from "@/lib/auth/session";
import { db } from "@/db";
import { institutionFriends } from "@/db/schema";
import {
  arePhonesSame,
  canonicalizePhone,
  institutionFriendSchema,
  type InstitutionFriendInput,
} from "@/lib/validations/profile";
import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import type { ActionResult } from "./auth";

function parseFriendFormData(
  formData: FormData
): { data: InstitutionFriendInput } | { error: string } {
  const parsed = institutionFriendSchema.safeParse({
    friendName: String(formData.get("friendName") ?? ""),
    department: String(formData.get("department") ?? ""),
    year: String(formData.get("year") ?? ""),
    rollOrEmail: String(formData.get("rollOrEmail") ?? ""),
    phone: String(formData.get("phone") ?? ""),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message || "Please enter valid friend details.",
    };
  }
  return { data: parsed.data };
}

/** Adds up to one friend studying in the same institution to the student's profile. */
export async function addInstitutionFriendAction(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const session = await getSession();
  if (!session || !session.user.isActive) {
    return { error: "Please sign in to add friend details." };
  }

  const parsed = parseFriendFormData(formData);
  if ("error" in parsed) {
    return { error: parsed.error };
  }

  if (arePhonesSame(session.user.phone, parsed.data.phone)) {
    return {
      error: "Friend's phone number cannot be the same as your phone number.",
    };
  }

  const [existing] = await db
    .select({ id: institutionFriends.id })
    .from(institutionFriends)
    .where(eq(institutionFriends.participantId, session.user.id))
    .limit(1);

  if (existing) {
    return {
      error: "You can add only one friend's details.",
    };
  }

  const phoneCanonical = canonicalizePhone(parsed.data.phone);

  const [duplicateFriendPhone] = await db
    .select({ id: institutionFriends.id })
    .from(institutionFriends)
    .where(
      and(
        eq(institutionFriends.phoneCanonical, phoneCanonical),
        ne(institutionFriends.participantId, session.user.id)
      )
    )
    .limit(1);

  if (duplicateFriendPhone) {
    return {
      error: "This friend's phone number is already used in another account.",
    };
  }

  try {
    await db.insert(institutionFriends).values({
      participantId: session.user.id,
      friendName: parsed.data.friendName,
      department: parsed.data.department,
      year: parsed.data.year,
      rollOrEmail: parsed.data.rollOrEmail,
      phone: parsed.data.phone,
      phoneCanonical,
    });
  } catch (err) {
    const pgErr = err as {
      code?: string;
      constraint?: string;
      cause?: { code?: string; constraint?: string };
    };
    const code = pgErr?.code || pgErr?.cause?.code;
    const constraint = pgErr?.constraint || pgErr?.cause?.constraint || "";
    if (code === "23505") {
      if (constraint.includes("phone_canonical")) {
        return {
          error: "This friend's phone number is already used in another account.",
        };
      }
      return {
        error: "You can add only one friend's details.",
      };
    }
    throw err;
  }

  revalidatePath("/dashboard/profile");
  return { success: true, message: "Friend details saved." };
}

/** Updates the signed-in student's saved institution friend details. */
export async function updateInstitutionFriendAction(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const session = await getSession();
  if (!session || !session.user.isActive) {
    return { error: "Please sign in to update friend details." };
  }

  const friendId = String(formData.get("friendId") || "").trim();
  if (!friendId) {
    return { error: "Invalid friend record." };
  }

  const parsed = parseFriendFormData(formData);
  if ("error" in parsed) {
    return { error: parsed.error };
  }

  if (arePhonesSame(session.user.phone, parsed.data.phone)) {
    return {
      error: "Friend's phone number cannot be the same as your phone number.",
    };
  }

  const phoneCanonical = canonicalizePhone(parsed.data.phone);

  const [duplicateFriendPhone] = await db
    .select({ id: institutionFriends.id })
    .from(institutionFriends)
    .where(
      and(
        eq(institutionFriends.phoneCanonical, phoneCanonical),
        ne(institutionFriends.participantId, session.user.id)
      )
    )
    .limit(1);

  if (duplicateFriendPhone) {
    return {
      error: "This friend's phone number is already used in another account.",
    };
  }

  let updated: { id: string } | undefined;
  try {
    [updated] = await db
      .update(institutionFriends)
      .set({
        friendName: parsed.data.friendName,
        department: parsed.data.department,
        year: parsed.data.year,
        rollOrEmail: parsed.data.rollOrEmail,
        phone: parsed.data.phone,
        phoneCanonical,
      })
      .where(
        and(
          eq(institutionFriends.id, friendId),
          eq(institutionFriends.participantId, session.user.id)
        )
      )
      .returning({ id: institutionFriends.id });
  } catch (err) {
    const pgErr = err as { code?: string; cause?: { code?: string } };
    if (pgErr?.code === "23505" || pgErr?.cause?.code === "23505") {
      return {
        error: "This friend's phone number is already used in another account.",
      };
    }
    throw err;
  }

  if (!updated) {
    return { error: "Friend record not found." };
  }

  revalidatePath("/dashboard/profile");
  return { success: true, message: "Friend details updated." };
}

/** Removes an institution friend belonging to the signed-in student. */
export async function deleteInstitutionFriendAction(
  friendId: string
): Promise<ActionResult> {
  const session = await getSession();
  if (!session || !session.user.isActive) {
    return { error: "Please sign in to manage friend details." };
  }

  const trimmedId = friendId.trim();
  if (!trimmedId) {
    return { error: "Invalid friend record." };
  }

  await db
    .delete(institutionFriends)
    .where(
      and(
        eq(institutionFriends.id, trimmedId),
        eq(institutionFriends.participantId, session.user.id)
      )
    );

  revalidatePath("/dashboard/profile");
  return { success: true, message: "Friend removed." };
}
