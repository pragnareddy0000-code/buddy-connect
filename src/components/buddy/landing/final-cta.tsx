import Link from "next/link";
import { ArrowRight } from "lucide-react";

type FinalCtaProps = {
  isAdmin?: boolean;
};

export function FinalCta({ isAdmin = false }: FinalCtaProps) {
  return (
    <section className="relative w-full py-32 px-6 bg-[radial-gradient(circle_at_center,#631218_0%,#170305_100%)] text-center overflow-hidden border-y border-[#D4A72C]/30">
      <div className="max-w-4xl mx-auto relative z-10">
        <p className="text-[11px] font-bold tracking-[0.35em] uppercase text-[#E5BE45] mb-6">
          THE PROGRAM AWAITS
        </p>

        <h2 className="font-serif text-4xl sm:text-6xl md:text-7xl font-bold tracking-tight text-[#FFF9EF] leading-[1.05] mb-6">
          READY TO MAKE
          <br />
          <span className="text-[#E5BE45]">BUDDY CONNECT</span> YOURS?
        </h2>

        <p className="text-base sm:text-lg text-[#FFF9EF]/80 max-w-2xl mx-auto mb-12 font-light">
          Meet new friends across departments, explore campus together, join
          interactive sessions, and unlock your digital QR passes in minutes.
        </p>

        {isAdmin ? (
          <a
            href="#activities"
            className="inline-flex items-center gap-3 px-10 py-5 rounded-full bg-[#E5BE45] text-[#111111] font-bold text-sm tracking-widest uppercase hover:bg-[#D4A72C] transition-all shadow-[0_0_40px_rgba(229,190,69,0.4)] hover:scale-105"
          >
            Explore Activities <ArrowRight className="w-5 h-5" />
          </a>
        ) : (
          <Link
            href="/register"
            className="inline-flex items-center gap-3 px-10 py-5 rounded-full bg-[#E5BE45] text-[#111111] font-bold text-sm tracking-widest uppercase hover:bg-[#D4A72C] transition-all shadow-[0_0_40px_rgba(229,190,69,0.4)] hover:scale-105"
          >
            Register Free <ArrowRight className="w-5 h-5" />
          </Link>
        )}
      </div>
    </section>
  );
}
