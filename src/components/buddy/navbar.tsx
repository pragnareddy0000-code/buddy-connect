"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { BuddyLogo } from "./buddy-logo";
import { REGISTRATIONS_COMING_SOON } from "@/config/site";

interface NavbarProps {
  userRole?: string | null;
}

export function Navbar({ userRole }: NavbarProps) {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 40);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const dashboardHref =
    userRole === "ADMIN"
      ? "/admin"
      : userRole === "FACULTY_COORDINATOR" || userRole === "STUDENT_COORDINATOR"
      ? "/coordinator"
      : "/dashboard";

  const dashboardLabel =
    userRole === "ADMIN"
      ? "Admin Control Center"
      : userRole === "FACULTY_COORDINATOR" || userRole === "STUDENT_COORDINATOR"
      ? "Coordinator Portal"
      : "My Buddy Connect";

  return (
    <header
      className={`fixed top-0 left-0 w-full z-50 transition-all duration-300 ${
        isScrolled
          ? "py-3 sm:py-3.5 px-3 sm:px-6 md:px-10 lg:px-14 bg-[#0B162C]/95 backdrop-blur-md border-b border-[#3B82F6]/30 shadow-2xl"
          : "py-4 sm:py-5 px-3 sm:px-6 md:px-10 lg:px-14 bg-gradient-to-b from-black/80 to-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-4">
        <BuddyLogo size="sm" />

        <div className="flex items-center gap-1.5 sm:gap-4 shrink-0">
          {userRole ? (
            <Link
              href={dashboardHref}
              className="inline-flex items-center gap-1.5 sm:gap-2 bg-[#132242] text-[#FB923C] border border-[#3B82F6]/40 px-2.5 sm:px-5 py-2 sm:py-2.5 rounded text-[10px] sm:text-xs font-bold tracking-[0.06em] sm:tracking-[0.12em] uppercase hover:bg-[#FB923C] hover:text-[#0B162C] transition-all whitespace-nowrap"
            >
              {dashboardLabel}
            </Link>
          ) : (
            <Link
              href="/auth/login"
              className="text-[10px] sm:text-xs font-semibold tracking-[0.06em] sm:tracking-[0.12em] uppercase text-[#F8FAFF]/85 hover:text-[#FB923C] px-1.5 sm:px-3 py-2 transition-colors whitespace-nowrap"
            >
              Sign In
            </Link>
          )}

          {userRole !== "ADMIN" &&
            (REGISTRATIONS_COMING_SOON ? (
              <span className="inline-flex items-center gap-1 sm:gap-2 bg-[#EA580C]/20 text-[#FB923C] px-2.5 sm:px-4 py-2 rounded text-[10px] sm:text-xs font-bold tracking-[0.06em] sm:tracking-[0.12em] uppercase border border-[#FB923C]/40 whitespace-nowrap">
                <span className="sm:hidden">Coming Soon</span>
                <span className="hidden sm:inline">Registrations Coming Soon</span>
              </span>
            ) : (
              <Link
                href="/register"
                className="inline-flex items-center gap-1 sm:gap-2 bg-[#EA580C] text-[#F8FAFF] px-2.5 sm:px-5 py-2 sm:py-2.5 rounded text-[10px] sm:text-xs font-bold tracking-[0.06em] sm:tracking-[0.12em] uppercase border border-[#FB923C]/40 shadow-lg shadow-[#EA580C]/30 hover:bg-[#F97316] hover:-translate-y-0.5 transition-all whitespace-nowrap"
              >
                Register Free
                <span>→</span>
              </Link>
            ))}
        </div>
      </div>
    </header>
  );
}
