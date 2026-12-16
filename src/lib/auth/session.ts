import { cache } from "react";
import { headers } from "next/headers";
import { serverAuth } from "@/lib/auth/server";
import { db } from "@/db";
import { profiles, type Profile } from "@/db/schema";
import { eq } from "drizzle-orm";

export interface AppSession {
  user: Profile;
  emailVerified: boolean;
  authUserId: string;
}

export const getSession = cache(async (): Promise<AppSession | null> => {
  // Short-circuit immediately when no Neon Auth session cookie is present so
  // anonymous visitors do not incur a remote get-session HTTP round trip.
  const cookieHeader = (await headers()).get("cookie") || "";
  if (!cookieHeader.includes("neon-auth.session_token")) {
    return null;
  }

  let authData: Awaited<ReturnType<typeof serverAuth.getSession>>["data"] | null = null;
  try {
    const res = await serverAuth.getSession();
    authData = res.data;
  } catch (err) {
    console.error("Neon Auth getSession error:", err);
    return null;
  }

  const authUser = authData?.user;
  if (!authUser?.id || !authUser.email) {
    return null;
  }

  const normalizedEmail = authUser.email.toLowerCase().trim();
  const displayName = (authUser.name || normalizedEmail.split("@")[0] || "Student").trim();

  // 1. Lookup by Neon Auth userId
  let [profile] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.userId, authUser.id))
    .limit(1);

  // 2. If not found, link pre-provisioned pending profile only when email is verified,
  // or auto-create a fresh PARTICIPANT profile.
  if (!profile) {
    const [existingByEmail] = await db
      .select()
      .from(profiles)
      .where(eq(profiles.email, normalizedEmail))
      .limit(1);

    if (existingByEmail) {
      if (authUser.emailVerified && existingByEmail.userId.startsWith("pending:")) {
        const [linked] = await db
          .update(profiles)
          .set({
            userId: authUser.id,
            updatedAt: new Date(),
          })
          .where(eq(profiles.id, existingByEmail.id))
          .returning();
        profile = linked;
      } else {
        // Security boundary: do not merge an unverified or mismatched userId onto another profile
        return null;
      }
    } else {
      const [created] = await db
        .insert(profiles)
        .values({
          userId: authUser.id,
          name: displayName,
          email: normalizedEmail,
          role: "PARTICIPANT", // Self-signup always creates a participant account
          isActive: true,
        })
        .onConflictDoNothing()
        .returning();

      if (created) {
        profile = created;
      } else {
        [profile] = await db
          .select()
          .from(profiles)
          .where(eq(profiles.userId, authUser.id))
          .limit(1);
      }
    }
  }

  if (!profile) return null;

  return {
    user: profile,
    emailVerified: Boolean(authUser.emailVerified),
    authUserId: authUser.id,
  };
});
