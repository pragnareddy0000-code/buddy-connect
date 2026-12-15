"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { BuddyLogo } from "./buddy-logo";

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
          ? "py-3.5 px-6 md:px-14 bg-[#111111]/95 backdrop-blur-md border-b border-[#D4A72C]/30 shadow-2xl"
          : "py-5 px-6 md:px-14 bg-gradient-to-b from-black/80 to-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        <BuddyLogo size="sm" />

        <div className="flex items-center gap-3 sm:gap-4">
          {userRole ? (
            <Link
              href={dashboardHref}
              className="inline-flex items-center gap-2 bg-[#1A1512] text-[#E5BE45] border border-[#D4A72C]/40 px-4 sm:px-5 py-2.5 rounded text-xs font-bold tracking-[0.12em] uppercase hover:bg-[#E5BE45] hover:text-[#111111] transition-all"
            >
              {dashboardLabel}
            </Link>
          ) : (
            <Link
              href="/auth/login"
              className="text-xs font-semibold tracking-[0.12em] uppercase text-[#FFF9EF]/85 hover:text-[#E5BE45] px-3 py-2 transition-colors"
            >
              Sign In
            </Link>
          )}

          {userRole !== "ADMIN" && (
            <Link
              href="/register"
              className="inline-flex items-center gap-2 bg-[#9E1B23] text-[#FFF9EF] px-4 sm:px-5 py-2.5 rounded text-xs font-bold tracking-[0.12em] uppercase border border-[#E5BE45]/40 shadow-lg shadow-[#9E1B23]/30 hover:bg-[#C62828] hover:-translate-y-0.5 transition-all"
            >
              Register Free
              <span>→</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
