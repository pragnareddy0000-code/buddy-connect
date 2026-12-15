import { ArrowRight } from "lucide-react";

export function EventMarquee() {
  const tickerText =
    "STUDENT NETWORKING  •  CAMPUS TOUR  •  TEAM GAMES  •  TECH EXPERT TALK  •  STUDY ABROAD  •  ";

  return (
    <section className="w-full py-16 bg-[#111111] border-y border-[#D4A72C]/20 overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 mb-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <p className="text-[11px] font-bold tracking-[0.35em] uppercase text-[#E5BE45] mb-2">
            BUDDY CONNECT 2026
          </p>
          <h2 className="font-serif text-3xl sm:text-5xl font-bold text-[#FFF9EF] leading-tight">
            DON&apos;T MISS THE MOMENTS.
          </h2>
        </div>

        <a
          href="#schedule"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#E5BE45] text-[#111111] font-bold text-xs tracking-widest uppercase hover:bg-[#D4A72C] transition-colors shrink-0"
        >
          View Schedule <ArrowRight className="w-4 h-4" />
        </a>
      </div>

      {/* Marquee Track */}
      <div className="relative flex overflow-x-hidden py-5 border-y border-[#D4A72C]/30 bg-[#1A1512]">
        <div className="animate-[marquee_20s_linear_infinite] whitespace-nowrap flex items-center">
          <span className="font-serif text-3xl sm:text-5xl font-bold tracking-[0.06em] text-[#E5BE45] mx-4">
            {tickerText}
          </span>
          <span className="font-serif text-3xl sm:text-5xl font-bold tracking-[0.06em] text-[#E5BE45] mx-4">
            {tickerText}
          </span>
        </div>
        <div className="animate-[marquee_20s_linear_infinite] whitespace-nowrap flex items-center">
          <span className="font-serif text-3xl sm:text-5xl font-bold tracking-[0.06em] text-[#E5BE45] mx-4">
            {tickerText}
          </span>
          <span className="font-serif text-3xl sm:text-5xl font-bold tracking-[0.06em] text-[#E5BE45] mx-4">
            {tickerText}
          </span>
        </div>
      </div>
    </section>
  );
}
