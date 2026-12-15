import Link from "next/link";
import { Compass, Home, Calendar } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[85vh] flex items-center justify-center px-6 py-24 bg-[#0B162C] text-[#F8FAFF]">
      <div className="max-w-lg w-full bg-[#132242] border border-[#3B82F6]/30 rounded-2xl p-8 sm:p-10 text-center shadow-2xl space-y-5">
        <div className="w-16 h-16 rounded-full bg-[#0B162C] border border-[#3B82F6]/35 flex items-center justify-center text-[#FB923C] mx-auto">
          <Compass className="w-8 h-8" />
        </div>
        <span className="text-xs font-bold tracking-[0.25em] text-[#FB923C] uppercase block">
          Page Not Found • 404
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#F8FAFF]">
          Lost on campus?
        </h1>
        <p className="text-sm text-[#F8FAFF]/70">
          The page you are looking for moved or does not exist.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#EA580C] hover:bg-[#C2410C] text-[#F8FAFF] border border-[#FB923C]/40 text-xs font-bold uppercase tracking-wider rounded-full transition-colors"
          >
            <Home className="w-4 h-4" />
            <span>Buddy Connect Home</span>
          </Link>
          <Link
            href="/events"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#0B162C] border border-[#3B82F6]/30 text-[#F8FAFF] hover:border-[#FB923C] hover:text-[#FB923C] text-xs font-semibold uppercase tracking-wider rounded-full transition-colors"
          >
            <Calendar className="w-4 h-4" />
            <span>Browse Activities</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
