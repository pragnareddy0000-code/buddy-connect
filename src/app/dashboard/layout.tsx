import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireAuth } from "@/lib/auth/permissions";
import { logoutAction } from "@/actions/auth";
import { type SidebarLink } from "@/components/dashboard/dashboard-sidebar";
import { DashboardShell } from "./dashboard-shell";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAuth();
  if (user.role === "ADMIN") {
    redirect("/admin");
  }

  const links: SidebarLink[] = [
    { label: "My Buddy Connect", href: "/dashboard", iconName: "dashboard" },
    { label: "Register Activities", href: "/register", iconName: "events" },
    { label: "My Passes", href: "/dashboard/registrations", iconName: "qr" },
    { label: "Certificates", href: "/dashboard/certificates", iconName: "certificates" },
    { label: "Profile", href: "/dashboard/profile", iconName: "profile" },
  ];

  const extraLinks: SidebarLink[] = [];
  if (
    user.role === "FACULTY_COORDINATOR" ||
    user.role === "STUDENT_COORDINATOR"
  ) {
    extraLinks.push({
      label: "Coordinator Portal →",
      href: "/coordinator",
      iconName: "coordinator",
    });
  }

  const isProfileIncomplete =
    !user.institution?.trim() ||
    !user.department?.trim() ||
    !user.year?.trim() ||
    !user.phone?.trim();

  const sidebarProps = {
    portalTitle: "MY BUDDY CONNECT",
    portalBadge: "Student",
    user: {
      name: user.name,
      role: user.role,
      department: user.department,
      institution: user.institution,
    },
    links,
    extraLinks,
    logoutAction,
  };

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0B162C] text-[#F8FAFF] flex flex-col md:flex-row">
          <main className="flex-1 min-w-0 w-full p-4 sm:p-6 md:p-8 lg:p-10 overflow-y-auto">
            <div className="max-w-5xl mx-auto w-full">{children}</div>
          </main>
        </div>
      }
    >
      <DashboardShell
        sidebarProps={sidebarProps}
        isProfileIncomplete={isProfileIncomplete}
      >
        {children}
      </DashboardShell>
    </Suspense>
  );
}
