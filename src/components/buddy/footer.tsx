import Link from "next/link";
import { BuddyLogo } from "./buddy-logo";
import { REGISTRATIONS_COMING_SOON } from "@/config/site";

export function Footer() {
  return (
    <footer className="bg-[#071022] border-t border-[#3B82F6]/20 pt-12 sm:pt-16 pb-8 sm:pb-10 px-4 sm:px-6 md:px-10 lg:px-14 text-[#F8FAFF]">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8 pb-12 border-b border-white/10">
          <div>
            <BuddyLogo size="lg" />
            <p className="mt-3 text-sm text-[#F8FAFF]/65 max-w-md">
              Free campus peer networking, guided campus tour, international tech expert session, study abroad pathways, and team games. Schedule and registration dates will be announced soon.
            </p>
          </div>

          <div className="w-full md:w-auto flex flex-wrap gap-4">
            {REGISTRATIONS_COMING_SOON ? (
              <span className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#EA580C]/20 text-[#FB923C] px-6 py-3 rounded text-xs font-bold tracking-[0.14em] uppercase border border-[#FB923C]/40">
                Registrations Coming Soon
              </span>
            ) : (
              <Link
                href="/register"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#EA580C] text-[#F8FAFF] px-6 py-3 rounded text-xs font-bold tracking-[0.14em] uppercase border border-[#FB923C]/40 hover:bg-[#F97316] transition-all"
              >
                Register Free →
              </Link>
            )}
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-center sm:text-left gap-3 sm:gap-4 text-xs text-[#F8FAFF]/45 tracking-wider">
          <span>© 2026 Buddy Connect 2026. All rights reserved.</span>
          <span className="text-[#60A5FA]/80 font-medium">
            CONNECT • EXPLORE • GROW
          </span>
          <span>EST. 2026 • PUTTAPARTHI</span>
        </div>
      </div>
    </footer>
  );
}
