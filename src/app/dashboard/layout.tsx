import { requireAuth } from "@/lib/auth/permissions";
import { logoutAction } from "@/actions/auth";
import { DashboardSidebar, type SidebarLink } from "@/components/dashboard/dashboard-sidebar";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAuth();

  const links: SidebarLink[] = [
    { label: "My Buddy Connect", href: "/dashboard", iconName: "dashboard" },
    { label: "Register Activities", href: "/register", iconName: "events" },
    { label: "My Passes", href: "/dashboard/registrations", iconName: "qr" },
    { label: "Certificates", href: "/dashboard/certificates", iconName: "certificates" },
    { label: "Profile & Origin", href: "/dashboard/profile", iconName: "profile" },
  ];

  const extraLinks: SidebarLink[] = [];
  if (user.role === "ADMIN") {
    extraLinks.push({ label: "Admin Panel →", href: "/admin", iconName: "admin" });
  } else if (
    user.role === "FACULTY_COORDINATOR" ||
    user.role === "STUDENT_COORDINATOR"
  ) {
    extraLinks.push({
      label: "Coordinator Portal →",
      href: "/coordinator",
      iconName: "coordinator",
    });
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50 flex flex-col md:flex-row">
      <DashboardSidebar
        portalTitle="MY BUDDY CONNECT"
        portalBadge="Student"
        user={{
          name: user.name,
          role: user.role,
          department: user.department,
          institution: user.institution,
        }}
        links={links}
        extraLinks={extraLinks}
        logoutAction={logoutAction}
      />

      <main className="flex-1 p-5 sm:p-8 lg:p-10 overflow-y-auto max-w-6xl">
        {children}
      </main>
    </div>
  );
}
