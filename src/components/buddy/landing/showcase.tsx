import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function Showcase() {
  return (
    <section className="w-full py-24 sm:py-32 px-6 bg-[#111111] text-[#FFF9EF]">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
          <div>
            <p className="text-[11px] font-bold tracking-[0.35em] uppercase text-[#E5BE45] mb-3">
              THE HEART OF BUDDY CONNECT
            </p>
            <h2 className="font-serif text-4xl sm:text-6xl font-bold tracking-tight leading-none text-[#FFF9EF]">
              ROOTED IN
              <br />
              <span className="text-[#E5BE45]">CONNECTION</span>
            </h2>
          </div>

          <p className="text-sm text-[#FFF9EF]/70 max-w-md font-light">
            From breaking the ice across departments to interactive campus tours
            and international tech &amp; study sessions — every moment is built
            for students to connect and grow.
          </p>
        </div>

        {/* Two Cards Showcase */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <Link
            href="#activities"
            className="group relative rounded-2xl overflow-hidden border border-[#D4A72C]/30 bg-[#1A1512] flex flex-col justify-end min-h-[460px] p-8 sm:p-10 transition-all hover:border-[#E5BE45]"
          >
            <img
              src="/images/culturals/Culturals.jpeg"
              alt="Student Networking & Campus Life"
              className="absolute inset-0 w-full h-full object-cover opacity-55 group-hover:scale-105 group-hover:opacity-70 transition-all duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-transparent" />

            <div className="relative z-10">
              <div className="text-[11px] font-bold tracking-[0.35em] text-[#E5BE45] uppercase mb-3">
                01
              </div>
              <h3 className="font-serif text-3xl sm:text-4xl font-bold text-[#FFF9EF] mb-4">
                CAMPUS &amp; PEER EXPLORATION
              </h3>
              <p className="text-sm text-[#FFF9EF]/80 leading-relaxed mb-6 font-light">
                Meet peers across departments, walk through labs and student
                spaces on a guided Campus Tour, and share meals in Buddy Lunch
                &amp; Team Games.
              </p>
              <div className="inline-flex items-center gap-2 text-xs font-bold tracking-widest uppercase text-[#E5BE45] group-hover:gap-3 transition-all">
                EXPLORE ACTIVITIES <ArrowRight className="w-4 h-4" />
              </div>
            </div>
          </Link>

          <Link
            href="/events"
            className="group relative rounded-2xl overflow-hidden border border-[#D4A72C]/30 bg-[#1A1512] flex flex-col justify-end min-h-[460px] p-8 sm:p-10 transition-all hover:border-[#E5BE45]"
          >
            <img
              src="/images/creative-media/Creative-media.jpeg"
              alt="International Tech Talk & Study Abroad"
              className="absolute inset-0 w-full h-full object-cover opacity-55 group-hover:scale-105 group-hover:opacity-70 transition-all duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-transparent" />

            <div className="relative z-10">
              <div className="text-[11px] font-bold tracking-[0.35em] text-[#E5BE45] uppercase mb-3">
                02
              </div>
              <h3 className="font-serif text-3xl sm:text-4xl font-bold text-[#FFF9EF] mb-4">
                TECH TALK &amp; GLOBAL HORIZONS
              </h3>
              <p className="text-sm text-[#FFF9EF]/80 leading-relaxed mb-6 font-light">
                Learn directly from industry speakers during the International
                Tech Talk, lead student huddles, and explore international study
                pathways.
              </p>
              <div className="inline-flex items-center gap-2 text-xs font-bold tracking-widest uppercase text-[#E5BE45] group-hover:gap-3 transition-all">
                VIEW ALL SESSIONS <ArrowRight className="w-4 h-4" />
              </div>
            </div>
          </Link>
        </div>
      </div>
    </section>
  );
}
