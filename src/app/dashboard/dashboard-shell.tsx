"use client";

import { usePathname, useSearchParams } from "next/navigation";
import {
  DashboardSidebar,
  type DashboardSidebarProps,
} from "@/components/dashboard/dashboard-sidebar";

interface DashboardShellProps {
  sidebarProps: DashboardSidebarProps;
  isProfileIncomplete: boolean;
  children: React.ReactNode;
}

export function DashboardShell({
  sidebarProps,
  isProfileIncomplete,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const hideMenuOnProfileOnboarding =
    pathname === "/dashboard/profile" &&
    (isProfileIncomplete || searchParams.get("onboarding") === "1");

  return (
    <div className="min-h-screen bg-[#0B162C] text-[#F8FAFF] flex flex-col md:flex-row">
      {!hideMenuOnProfileOnboarding && <DashboardSidebar {...sidebarProps} />}

      <main className="flex-1 min-w-0 w-full p-4 sm:p-6 md:p-8 lg:p-10 overflow-y-auto">
        <div className="max-w-5xl mx-auto w-full">{children}</div>
      </main>
    </div>
  );
}
