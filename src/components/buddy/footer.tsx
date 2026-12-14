import Link from "next/link";
import { BuddyLogo } from "./buddy-logo";

export function Footer() {
  return (
    <footer className="border-t border-slate-800 bg-slate-950 text-slate-400">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="space-y-2">
          <BuddyLogo size="sm" />
          <p className="text-xs text-slate-400 max-w-md">
            Buddy Connect 2026 — Free campus peer networking, guided campus tour, and international opportunities. All schedule times are in India Standard Time (IST).
          </p>
        </div>

        <div className="flex flex-wrap gap-5 text-xs font-medium">
          <Link href="/events" className="hover:text-white">
            Activities
          </Link>
          <Link href="/schedule" className="hover:text-white">
            Schedule
          </Link>
          <Link href="/gallery" className="hover:text-white">
            Gallery
          </Link>
          <Link href="/results" className="hover:text-white">
            Results
          </Link>
          <Link href="/register" className="text-sky-400 hover:underline">
            Register free
          </Link>
        </div>
      </div>
    </footer>
  );
}
