import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function PostLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const session = await getSession();
  if (!session) {
    redirect("/auth/login");
  }
  if (!session.user.isActive) {
    redirect("/auth/login?disabled=1");
  }
  if (!session.emailVerified) {
    redirect("/auth/verify-email");
  }

  const { next } = await searchParams;
  if (next && next.startsWith("/") && !next.startsWith("//")) {
    redirect(next);
  }

  if (session.user.role === "ADMIN") {
    redirect("/admin");
  }
  if (
    session.user.role === "FACULTY_COORDINATOR" ||
    session.user.role === "STUDENT_COORDINATOR"
  ) {
    redirect("/coordinator");
  }

  const isProfileIncomplete =
    !session.user.institution?.trim() ||
    !session.user.department?.trim() ||
    !session.user.year?.trim() ||
    !session.user.phone?.trim();

  if (isProfileIncomplete) {
    redirect("/dashboard/profile?onboarding=1");
  }

  redirect("/dashboard");
}
