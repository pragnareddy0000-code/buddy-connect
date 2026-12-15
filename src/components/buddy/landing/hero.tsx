import Link from "next/link";
import { ArrowRight } from "lucide-react";

type HeroProps = {
  isAdmin?: boolean;
};

export function Hero({ isAdmin = false }: HeroProps) {
  return (
    <section className="relative min-h-screen flex flex-col justify-center items-center text-center px-6 pt-32 pb-20 overflow-hidden bg-[#111111]">
      {/* Hero Background Image & Overlays */}
      <div className="absolute inset-0 pointer-events-none select-none overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat scale-105 opacity-75"
          style={{
            backgroundImage: "url('/images/hero/heroimage.jpeg')",
          }}
        />
        <div className="absolute inset-0 bg-black/55" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,rgba(158,27,35,0.45)_0%,transparent_75%)]" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-transparent to-[#111111]" />
      </div>

      {/* Decorative Rotating Rings */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden flex items-center justify-center">
        <div className="w-[820px] h-[820px] rounded-full border border-dashed border-[#D4A72C]/20 animate-[spin_60s_linear_infinite]" />
        <div className="absolute w-[620px] h-[620px] rounded-full border border-dashed border-[#D4A72C]/15 animate-[spin_45s_linear_infinite_reverse]" />
      </div>

      {/* Main Centered Content */}
      <div className="relative z-10 max-w-5xl mx-auto">
        <p className="text-[11px] font-bold tracking-[0.42em] uppercase text-[#E5BE45] mb-6 drop-shadow-md">
          A STUDENT WELCOME CELEBRATION
        </p>

        <h1 className="font-serif text-[46px] sm:text-7xl md:text-8xl font-bold tracking-[0.04em] text-[#FFF9EF] leading-[0.95] drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)]">
          BUDDY CONNECT
          <span className="block text-[#E5BE45] mt-2">2026</span>
        </h1>

        <p className="font-serif italic text-xl sm:text-3xl text-[#FFF9EF]/90 mt-8 tracking-wide drop-shadow-md">
          WHERE FRIENDSHIP MEETS DISCOVERY
        </p>

        <p className="text-xs sm:text-sm font-medium tracking-[0.3em] uppercase text-[#E5BE45]/85 mt-6 drop-shadow">
          NETWORKING • CAMPUS TOUR • TECH TALK • STUDY ABROAD
        </p>

        <div className="mt-12 flex flex-col sm:flex-row items-center justify-center gap-4">
          <a
            href="#activities"
            className="w-full sm:w-auto px-8 py-4 rounded-full bg-[#9E1B23] text-[#FFF9EF] font-semibold text-sm tracking-widest uppercase hover:bg-[#6E1018] transition-all flex items-center justify-center gap-2 border border-[#E5BE45]/40 shadow-[0_0_25px_rgba(158,27,35,0.6)]"
          >
            Explore Activities
            <ArrowRight className="w-4 h-4" />
          </a>

          {isAdmin ? (
            <a
              href="#schedule"
              className="w-full sm:w-auto px-8 py-4 rounded-full border border-[#FFF9EF]/30 text-[#FFF9EF] bg-black/40 backdrop-blur-sm font-semibold text-sm tracking-widest uppercase hover:border-[#E5BE45] hover:text-[#E5BE45] transition-all"
            >
              View Schedule
            </a>
          ) : (
            <Link
              href="/register"
              className="w-full sm:w-auto px-8 py-4 rounded-full border border-[#FFF9EF]/30 text-[#FFF9EF] bg-black/40 backdrop-blur-sm font-semibold text-sm tracking-widest uppercase hover:border-[#E5BE45] hover:text-[#E5BE45] transition-all"
            >
              Register Free
            </Link>
          )}
        </div>
      </div>

      {/* Bottom Corner Anchors */}
      <div className="w-full max-w-7xl mx-auto px-6 pt-24 pb-4 flex flex-col sm:flex-row items-center justify-between text-[11px] font-medium tracking-[0.28em] text-[#FFF9EF]/70 uppercase gap-4 z-10 relative">
        <span>EST. 2026</span>
        <span className="text-[#E5BE45]">CONNECT • EXPLORE • GROW</span>
        <span>PUTTAPARTHI</span>
      </div>
    </section>
  );
}
