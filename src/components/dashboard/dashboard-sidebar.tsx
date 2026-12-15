"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BuddyLogo } from "@/components/buddy/buddy-logo";
import {
  Menu,
  X,
  ArrowLeft,
  LogOut,
  LayoutDashboard,
  Calendar,
  ClipboardList,
  Users,
  UserCheck,
  Clock,
  Trophy,
  Settings,
  Award,
  User,
  Shield,
  Briefcase,
  Shuffle,
  Image as ImageIcon,
  QrCode,
  MapPin,
  type LucideIcon,
} from "lucide-react";

export type SidebarIconName =
  | "dashboard"
  | "events"
  | "registrations"
  | "participants"
  | "coordinators"
  | "schedule"
  | "results"
  | "settings"
  | "certificates"
  | "profile"
  | "admin"
  | "coordinator"
  | "user"
  | "shuffle"
  | "gallery"
  | "qr"
  | "map";

const ICON_MAP: Record<SidebarIconName, LucideIcon> = {
  dashboard: LayoutDashboard,
  events: Calendar,
  registrations: ClipboardList,
  participants: Users,
  coordinators: UserCheck,
  schedule: Clock,
  results: Trophy,
  settings: Settings,
  certificates: Award,
  profile: User,
  admin: Shield,
  coordinator: Briefcase,
  user: User,
  shuffle: Shuffle,
  gallery: ImageIcon,
  qr: QrCode,
  map: MapPin,
};

export interface SidebarLink {
  label: string;
  href: string;
  iconName?: SidebarIconName;
}

export interface DashboardSidebarProps {
  portalTitle: string;
  portalBadge?: string;
  user: {
    name: string;
    role: string;
    department?: string | null;
    institution?: string | null;
  };
  links: SidebarLink[];
  extraLinks?: SidebarLink[];
  logoutAction: () => Promise<void> | void;
}

export function DashboardSidebar({
  portalTitle,
  portalBadge,
  user,
  links,
  extraLinks,
  logoutAction,
}: DashboardSidebarProps) {
  const [openPath, setOpenPath] = useState<string | null>(null);
  const pathname = usePathname();
  const mobileOpen = openPath === pathname;

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "unset";
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [mobileOpen]);

  const renderNavContent = () => (
    <>
      <div>
        <div className="pb-5 border-b border-[#D4A72C]/20 mb-5">
          <BuddyLogo size="sm" />
          <div className="mt-4 p-3 bg-[#111111] rounded-xl border border-[#D4A72C]/30 shadow-inner">
            <span className="text-[10px] font-bold tracking-[0.2em] text-[#E5BE45] uppercase block truncate">
              {portalTitle}
            </span>
            <strong className="text-[#FFF9EF] text-xs block truncate mt-1">
              {user.name}
            </strong>
            <span className="text-[11px] text-[#FFF9EF]/60 block truncate mt-0.5">
              {user.department || user.institution || user.role.replace(/_/g, " ")}
            </span>
          </div>
        </div>

        <nav className="flex flex-col gap-1.5">
          {links.map((link) => {
            const isActive =
              pathname === link.href ||
              (link.href !== "/admin" &&
                link.href !== "/coordinator" &&
                link.href !== "/dashboard" &&
                pathname.startsWith(link.href));

            const Icon = link.iconName ? ICON_MAP[link.iconName] : undefined;

            return (
              <Link
                key={link.label}
                href={link.href}
                onClick={() => setOpenPath(null)}
                className={`flex items-center gap-3 px-3.5 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold uppercase tracking-wider transition-all group ${
                  isActive
                    ? "bg-[#E5BE45]/15 text-[#E5BE45] border-l-2 border-[#E5BE45] font-bold shadow-sm"
                    : "text-[#FFF9EF]/80 hover:text-[#E5BE45] hover:bg-[#111111]"
                }`}
              >
                {Icon && (
                  <Icon
                    className={`w-4 h-4 transition-colors ${
                      isActive
                        ? "text-[#E5BE45]"
                        : "text-[#E5BE45]/60 group-hover:text-[#E5BE45]"
                    }`}
                  />
                )}
                <span>{link.label}</span>
              </Link>
            );
          })}

          {extraLinks && extraLinks.length > 0 && (
            <div className="pt-3 mt-3 border-t border-[#D4A72C]/20 flex flex-col gap-1.5">
              {extraLinks.map((link) => {
                const Icon = link.iconName ? ICON_MAP[link.iconName] : undefined;
                return (
                  <Link
                    key={link.label}
                    href={link.href}
                    onClick={() => setOpenPath(null)}
                    className="flex items-center gap-3 px-3.5 py-2.5 min-h-[44px] rounded-xl text-xs font-bold uppercase tracking-wider text-[#E5BE45] bg-[#9E1B23]/25 border border-[#D4A72C]/35 hover:bg-[#9E1B23]/45 transition-all"
                  >
                    {Icon && <Icon className="w-4 h-4 text-[#E5BE45]" />}
                    <span>{link.label}</span>
                  </Link>
                );
              })}
            </div>
          )}
        </nav>
      </div>

      <div className="pt-5 border-t border-[#D4A72C]/20 mt-6 flex items-center justify-between text-xs">
        <Link
          href="/"
          onClick={() => setOpenPath(null)}
          className="inline-flex items-center gap-1.5 text-[11px] text-[#FFF9EF]/65 hover:text-[#E5BE45] uppercase tracking-wider transition-colors py-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Public Site</span>
        </Link>
        <form action={logoutAction}>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 text-[11px] text-red-400 font-bold uppercase tracking-wider hover:text-red-300 transition-colors cursor-pointer py-2"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </form>
      </div>
    </>
  );

  return (
    <>
      <header className="md:hidden sticky top-0 z-40 bg-[#171310]/95 backdrop-blur-md border-b border-[#D4A72C]/25 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <BuddyLogo size="sm" />
          {portalBadge && (
            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-[#E5BE45]/15 text-[#E5BE45] border border-[#D4A72C]/35">
              {portalBadge}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpenPath((prev) => (prev === pathname ? null : pathname))}
          className="p-2.5 min-w-[44px] min-h-[44px] rounded-xl bg-[#111111] border border-[#D4A72C]/35 text-[#E5BE45] hover:bg-[#1A1512] transition-all flex items-center justify-center cursor-pointer"
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
            onClick={() => setOpenPath(null)}
          />
          <aside className="relative w-[84%] max-w-xs bg-[#171310] border-r border-[#D4A72C]/25 p-6 flex flex-col justify-between shadow-2xl z-10 overflow-y-auto">
            <div className="absolute top-4 right-4">
              <button
                type="button"
                onClick={() => setOpenPath(null)}
                className="p-2 rounded-full bg-[#111111] border border-[#D4A72C]/35 text-[#FFF9EF]/75 hover:text-[#E5BE45] cursor-pointer"
                aria-label="Close menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderNavContent()}
          </aside>
        </div>
      )}

      <aside className="hidden md:flex w-64 bg-[#171310] border-r border-[#D4A72C]/25 p-6 flex-col justify-between shrink-0 min-h-screen sticky top-0 h-screen overflow-y-auto">
        {renderNavContent()}
      </aside>
    </>
  );
}
