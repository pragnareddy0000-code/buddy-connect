import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { REGISTRATIONS_COMING_SOON } from "@/config/site";

type HeroProps = {
  isAdmin?: boolean;
};

const HIGHLIGHTS = [
  "NETWORKING",
  "CAMPUS TOUR",
  "TECH TALK",
  "STUDY ABROAD",
];

export function Hero({ isAdmin = false }: HeroProps) {
  return (
    <section className="relative lg:min-h-screen flex flex-col justify-center items-center text-center px-4 sm:px-6 pt-24 sm:pt-28 lg:pt-32 pb-10 sm:pb-14 lg:pb-20 overflow-hidden bg-[#0B162C]">
      {/* Desktop/Laptop Full-Poster Background & Readability Scrim */}
      <div className="hidden lg:flex absolute inset-0 pointer-events-none select-none overflow-hidden items-center justify-center">
        <div
          className="absolute inset-0 bg-contain bg-center bg-no-repeat opacity-80"
          style={{
            backgroundImage: "url('/images/hero/buddy-connect-hero-v3.jpg')",
          }}
        />
        <div className="absolute inset-0 bg-black/45" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-black/20 to-[#0B162C]" />
      </div>

      {/* Subtle Ambient Backdrop for Phone & Tablet */}
      <div className="lg:hidden absolute inset-0 pointer-events-none select-none bg-[radial-gradient(ellipse_at_50%_20%,rgba(37,99,235,0.28)_0%,transparent_65%)]" />

      {/* Decorative Rotating Rings */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden flex items-center justify-center">
        <div className="w-[320px] h-[320px] sm:w-[560px] sm:h-[560px] lg:w-[820px] lg:h-[820px] rounded-full border border-dashed border-[#3B82F6]/25 animate-[spin_60s_linear_infinite]" />
        <div className="absolute w-[230px] h-[230px] sm:w-[420px] sm:h-[420px] lg:w-[620px] lg:h-[620px] rounded-full border border-dashed border-[#FB923C]/20 animate-[spin_45s_linear_infinite_reverse]" />
      </div>

      {/* Main Centered Content */}
      <div className="relative z-10 max-w-5xl mx-auto w-full">
        <p className="text-[10px] sm:text-[11px] font-bold tracking-[0.26em] sm:tracking-[0.42em] uppercase text-[#60A5FA] mb-3 sm:mb-5 drop-shadow-md">
          A STUDENT WELCOME CELEBRATION
        </p>

        <h1 className="font-serif text-[40px] sm:text-6xl md:text-7xl lg:text-8xl font-bold tracking-[0.04em] text-[#F8FAFF] leading-[0.95] drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)]">
          BUDDY CONNECT
          <span className="block text-[#FB923C] mt-1.5 sm:mt-2">2026</span>
        </h1>

        <p className="font-serif italic text-lg sm:text-2xl md:text-3xl text-[#F8FAFF]/90 mt-4 sm:mt-7 tracking-wide drop-shadow-md">
          WHERE FRIENDSHIP MEETS DISCOVERY
        </p>

        <p className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[11px] sm:text-xs md:text-sm font-medium tracking-[0.16em] sm:tracking-[0.26em] uppercase text-[#60A5FA]/95 mt-4 sm:mt-6 drop-shadow">
          {HIGHLIGHTS.map((item, idx) => (
            <span key={item} className="inline-flex items-center gap-2.5 whitespace-nowrap">
              {idx > 0 && <span aria-hidden="true">•</span>}
              <span>{item}</span>
            </span>
          ))}
        </p>

        {/* Clean Uncropped Poster Frame on Phone & Tablet so text never collides */}
        <div className="lg:hidden mt-6 sm:mt-8 max-w-xl mx-auto rounded-2xl overflow-hidden border border-[#3B82F6]/45 shadow-2xl bg-[#132242]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/hero/buddy-connect-hero-v3.jpg"
            alt="2026 Buddy Connect — Sanskrithi Group of Institutions"
            className="w-full h-auto block"
          />
        </div>

        <div className="mt-6 sm:mt-9 lg:mt-12 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 max-w-sm sm:max-w-none mx-auto">
          <a
            href="#activities"
            className="w-full sm:w-auto px-6 sm:px-8 py-3.5 sm:py-4 rounded-full bg-[#EA580C] text-[#F8FAFF] font-semibold text-xs sm:text-sm tracking-widest uppercase hover:bg-[#C2410C] transition-all flex items-center justify-center gap-2 border border-[#FB923C]/40 shadow-[0_0_25px_rgba(234,88,12,0.6)]"
          >
            Explore Activities
            <ArrowRight className="w-4 h-4" />
          </a>

          {isAdmin ? (
            <a
              href="#schedule"
              className="w-full sm:w-auto px-6 sm:px-8 py-3.5 sm:py-4 rounded-full border border-[#F8FAFF]/30 text-[#F8FAFF] bg-black/40 backdrop-blur-sm font-semibold text-xs sm:text-sm tracking-widest uppercase hover:border-[#FB923C] hover:text-[#FB923C] transition-all text-center"
            >
              View Schedule
            </a>
          ) : REGISTRATIONS_COMING_SOON ? (
            <span className="w-full sm:w-auto px-6 sm:px-8 py-3.5 sm:py-4 rounded-full border border-[#FB923C]/40 text-[#FB923C] bg-[#132242]/80 backdrop-blur-sm font-semibold text-xs sm:text-sm tracking-widest uppercase text-center">
              Registrations Coming Soon
            </span>
          ) : (
            <Link
              href="/register"
              className="w-full sm:w-auto px-6 sm:px-8 py-3.5 sm:py-4 rounded-full border border-[#F8FAFF]/30 text-[#F8FAFF] bg-black/40 backdrop-blur-sm font-semibold text-xs sm:text-sm tracking-widest uppercase hover:border-[#FB923C] hover:text-[#FB923C] transition-all text-center"
            >
              Register Free
            </Link>
          )}
        </div>
      </div>

      {/* Bottom Corner Anchors */}
      <div className="w-full max-w-7xl mx-auto px-2 sm:px-6 pt-8 sm:pt-12 lg:pt-20 pb-2 flex flex-wrap sm:flex-nowrap items-center justify-center sm:justify-between text-[10px] sm:text-[11px] font-medium tracking-[0.2em] sm:tracking-[0.28em] text-[#F8FAFF]/70 uppercase gap-x-4 gap-y-2 z-10 relative">
        <span>EST. 2026</span>
        <span className="text-[#FB923C]">CONNECT • EXPLORE • GROW</span>
        <span>PUTTAPARTHI</span>
      </div>
    </section>
  );
}
