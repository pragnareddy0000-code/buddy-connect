import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { REGISTRATIONS_COMING_SOON } from "@/config/site";

type FinalCtaProps = {
  isAdmin?: boolean;
};

export function FinalCta({ isAdmin = false }: FinalCtaProps) {
  return (
    <section className="relative w-full py-20 sm:py-28 lg:py-32 px-4 sm:px-6 bg-[radial-gradient(circle_at_center,#1D4ED8_0%,#081430_100%)] text-center overflow-hidden border-y border-[#3B82F6]/30">
      <div className="max-w-4xl mx-auto relative z-10">
        <p className="text-[11px] font-bold tracking-[0.28em] sm:tracking-[0.35em] uppercase text-[#93C5FD] mb-5 sm:mb-6">
          THE PROGRAM AWAITS
        </p>

        <h2 className="font-serif text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight text-[#F8FAFF] leading-[1.05] mb-5 sm:mb-6">
          READY TO MAKE
          <br />
          <span className="text-[#FB923C]">BUDDY CONNECT</span> YOURS?
        </h2>

        <p className="text-sm sm:text-base lg:text-lg text-[#F8FAFF]/80 max-w-2xl mx-auto mb-8 sm:mb-12 font-light">
          Meet new friends across departments, explore campus together, join
          interactive sessions, and unlock your digital QR passes in minutes.
        </p>

        {isAdmin ? (
          <a
            href="#activities"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-8 sm:px-10 py-4 sm:py-5 rounded-full bg-[#F97316] text-white font-bold text-xs sm:text-sm tracking-widest uppercase hover:bg-[#EA580C] transition-all shadow-[0_0_40px_rgba(249,115,22,0.45)] hover:scale-105"
          >
            Explore Activities <ArrowRight className="w-5 h-5" />
          </a>
        ) : REGISTRATIONS_COMING_SOON ? (
          <span className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-8 sm:px-10 py-4 sm:py-5 rounded-full bg-[#132242] text-[#FB923C] border border-[#FB923C]/45 font-bold text-xs sm:text-sm tracking-widest uppercase">
            Registrations Coming Soon
          </span>
        ) : (
          <Link
            href="/register"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-8 sm:px-10 py-4 sm:py-5 rounded-full bg-[#F97316] text-white font-bold text-xs sm:text-sm tracking-widest uppercase hover:bg-[#EA580C] transition-all shadow-[0_0_40px_rgba(249,115,22,0.45)] hover:scale-105"
          >
            Register Free <ArrowRight className="w-5 h-5" />
          </Link>
        )}
      </div>
    </section>
  );
}
