"use client";

import { useState } from "react";
import Link from "next/link";
import { BuddyLogo } from "./buddy-logo";
import { Menu, X } from "lucide-react";

interface NavbarProps {
  userRole?: string | null;
}

export function Navbar({ userRole }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { label: "Home", href: "/" },
    { label: "Activities", href: "/events" },
    { label: "Schedule", href: "/schedule" },
    { label: "Gallery", href: "/gallery" },
    { label: "Results", href: "/results" },
  ];

  const dashboardHref =
    userRole === "ADMIN"
      ? "/admin"
      : userRole === "FACULTY_COORDINATOR" || userRole === "STUDENT_COORDINATOR"
      ? "/coordinator"
      : "/dashboard";

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-slate-950/90 backdrop-blur-md border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <BuddyLogo size="sm" />

          <nav className="hidden md:flex items-center gap-6">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-slate-300 hover:text-sky-300 transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-3">
            {userRole ? (
              <Link
                href={dashboardHref}
                className="px-4 py-2 min-h-[40px] inline-flex items-center rounded-xl bg-slate-900 border border-slate-700 text-sm font-semibold text-sky-300 hover:border-sky-400 transition-colors"
              >
                My Buddy Connect
              </Link>
            ) : (
              <Link
                href="/auth/login"
                className="px-3 py-2 text-sm font-medium text-slate-300 hover:text-white"
              >
                Sign in
              </Link>
            )}
            <Link
              href="/register"
              className="px-5 py-2 min-h-[40px] inline-flex items-center rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-sm font-bold transition-colors"
            >
              Register free
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="md:hidden p-2.5 min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl bg-slate-900 border border-slate-800 text-slate-200 cursor-pointer"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </header>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex justify-end">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-72 bg-slate-900 border-l border-slate-800 p-6 flex flex-col justify-between z-10">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-5">
                <BuddyLogo size="sm" />
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="p-2 rounded-lg text-slate-300 hover:text-white cursor-pointer"
                  aria-label="Close menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="flex flex-col gap-2">
                {navLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className="px-3 py-3 min-h-[44px] rounded-xl text-base font-medium text-slate-200 hover:bg-slate-800"
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>
            </div>

            <div className="flex flex-col gap-3 pt-5 border-t border-slate-800">
              {userRole ? (
                <Link
                  href={dashboardHref}
                  onClick={() => setMobileOpen(false)}
                  className="w-full min-h-[48px] flex items-center justify-center rounded-xl bg-slate-800 text-sky-300 font-semibold text-sm"
                >
                  My Buddy Connect
                </Link>
              ) : (
                <Link
                  href="/auth/login"
                  onClick={() => setMobileOpen(false)}
                  className="w-full min-h-[48px] flex items-center justify-center rounded-xl border border-slate-700 text-slate-200 font-semibold text-sm"
                >
                  Sign in
                </Link>
              )}
              <Link
                href="/register"
                onClick={() => setMobileOpen(false)}
                className="w-full min-h-[48px] flex items-center justify-center rounded-xl bg-sky-500 text-slate-950 font-bold text-sm"
              >
                Register free
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
