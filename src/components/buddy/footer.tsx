import Link from "next/link";
import { BuddyLogo } from "./buddy-logo";

export function Footer() {
  return (
    <footer className="bg-[#0C0A09] border-t border-[#D4A72C]/20 pt-16 pb-10 px-6 md:px-14 text-[#FFF9EF]">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8 pb-12 border-b border-white/10">
          <div>
            <BuddyLogo size="lg" />
            <p className="mt-3 text-sm text-[#FFF9EF]/65 max-w-md">
              Free campus peer networking, guided campus tour, international tech expert session, study abroad pathways, and team games. All schedule times are in India Standard Time (IST).
            </p>
          </div>

          <div className="flex flex-wrap gap-4">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 bg-[#9E1B23] text-[#FFF9EF] px-6 py-3 rounded text-xs font-bold tracking-[0.14em] uppercase border border-[#E5BE45]/40 hover:bg-[#C62828] transition-all"
            >
              Register Free →
            </Link>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#FFF9EF]/45 tracking-wider">
          <span>© 2026 Buddy Connect 2026. All rights reserved.</span>
          <span className="text-[#E5BE45]/70 font-medium">
            CONNECT • EXPLORE • GROW
          </span>
          <span>EST. 2026 • PUTTAPARTHI</span>
        </div>
      </div>
    </footer>
  );
}
