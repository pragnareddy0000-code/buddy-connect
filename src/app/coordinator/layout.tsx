import { requireCoordinator } from "@/lib/auth/permissions";
import { logoutAction } from "@/actions/auth";
import { DashboardSidebar, type SidebarLink } from "@/components/dashboard/dashboard-sidebar";

export const dynamic = "force-dynamic";

export default async function CoordinatorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireCoordinator();

  const links: SidebarLink[] = [
    { label: "My Assigned Events", href: "/coordinator", iconName: "events" },
  ];

  const extraLinks: SidebarLink[] = [];
  if (user.role === "ADMIN") {
    extraLinks.push({ label: "Admin Panel →", href: "/admin", iconName: "admin" });
  } else {
    extraLinks.push({ label: "My Buddy Connect", href: "/dashboard", iconName: "user" });
  }

  return (
    <div className="min-h-screen bg-[#111111] text-[#FFF9EF] flex flex-col md:flex-row">
      <DashboardSidebar
        portalTitle="COORDINATOR PORTAL"
        portalBadge={user.role === "FACULTY_COORDINATOR" ? "Faculty" : user.role === "ADMIN" ? "Admin" : "Student"}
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
