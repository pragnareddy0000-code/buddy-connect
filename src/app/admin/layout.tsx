import { requireAdmin } from "@/lib/auth/permissions";
import { logoutAction } from "@/actions/auth";
import { DashboardSidebar, type SidebarLink } from "@/components/dashboard/dashboard-sidebar";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAdmin();

  const links: SidebarLink[] = [
    { label: "Overview", href: "/admin", iconName: "dashboard" },
    { label: "Events", href: "/admin/events", iconName: "events" },
    { label: "Schedule (IST)", href: "/admin/schedule", iconName: "schedule" },
    { label: "Coordinators", href: "/admin/coordinators", iconName: "coordinators" },
    { label: "Participants", href: "/admin/participants", iconName: "participants" },
    { label: "Random Picker", href: "/admin/random-picker", iconName: "shuffle" },
    { label: "Gallery & Results", href: "/admin/gallery", iconName: "gallery" },
    { label: "Certificates", href: "/admin/certificates", iconName: "certificates" },
    { label: "Settings", href: "/admin/settings", iconName: "settings" },
  ];

  const extraLinks: SidebarLink[] = [
    { label: "Coordinator Portal", href: "/coordinator", iconName: "coordinator" },
    { label: "My Buddy Connect", href: "/dashboard", iconName: "user" },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50 flex flex-col md:flex-row">
      <DashboardSidebar
        portalTitle="ADMIN CONTROL CENTER"
        portalBadge="Admin"
        user={{
          name: user.name,
          role: user.role,
          department: user.department || "Buddy Connect Organizing Team",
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
