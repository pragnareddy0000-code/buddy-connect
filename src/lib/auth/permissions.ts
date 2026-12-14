import { redirect } from "next/navigation";
import { getSession, type AppSession } from "./session";
import { db } from "@/db";
import { eventCoordinators, type Profile, type ProfileRole } from "@/db/schema";
import { and, eq } from "drizzle-orm";

export async function requireSession(): Promise<AppSession> {
  const session = await getSession();
  if (!session) {
    redirect("/auth/login");
  }
  if (!session.user.isActive) {
    redirect("/auth/login?disabled=1");
  }
  return session;
}

export async function requireAuth(): Promise<Profile> {
  const session = await requireSession();
  return session.user;
}

export async function requireVerifiedAuth(): Promise<AppSession> {
  const session = await requireSession();
  if (!session.emailVerified) {
    redirect("/auth/verify-email");
  }
  return session;
}

export async function requireRole(allowedRoles: ProfileRole[]): Promise<Profile> {
  const user = await requireAuth();
  if (!allowedRoles.includes(user.role)) {
    if (user.role === "ADMIN") redirect("/admin");
    if (user.role === "FACULTY_COORDINATOR" || user.role === "STUDENT_COORDINATOR") {
      redirect("/coordinator");
    }
    redirect("/dashboard");
  }
  return user;
}

export async function requireAdmin(): Promise<Profile> {
  return await requireRole(["ADMIN"]);
}

export async function requireCoordinator(): Promise<Profile> {
  return await requireRole(["ADMIN", "FACULTY_COORDINATOR", "STUDENT_COORDINATOR"]);
}

/**
 * Enforces access in server actions/routes without relying on UI redirects alone.
 * Returns null if unauthenticated, inactive, or lacking permission.
 */
export async function getAuthorizedActor(
  allowedRoles?: ProfileRole[]
): Promise<{ user: Profile; emailVerified: boolean } | null> {
  const session = await getSession();
  if (!session || !session.user.isActive) return null;
  if (allowedRoles && !allowedRoles.includes(session.user.role)) {
    return null;
  }
  return { user: session.user, emailVerified: session.emailVerified };
}

/**
 * Verifies the actor is either ADMIN or an assigned coordinator for the target event.
 */
export async function authorizeEventCoordinator(
  eventId: string,
  options?: { facultyOnly?: boolean }
): Promise<{ user: Profile; slot: "ADMIN" | "FACULTY" | "STUDENT_1" | "STUDENT_2" } | null> {
  const actor = await getAuthorizedActor([
    "ADMIN",
    "FACULTY_COORDINATOR",
    "STUDENT_COORDINATOR",
  ]);
  if (!actor) return null;

  if (actor.user.role === "ADMIN") {
    return { user: actor.user, slot: "ADMIN" };
  }

  const [assignment] = await db
    .select()
    .from(eventCoordinators)
    .where(
      and(
        eq(eventCoordinators.eventId, eventId),
        eq(eventCoordinators.userId, actor.user.id)
      )
    )
    .limit(1);

  if (!assignment) return null;

  if (options?.facultyOnly && assignment.slot !== "FACULTY") {
    return null;
  }

  return { user: actor.user, slot: assignment.slot };
}
