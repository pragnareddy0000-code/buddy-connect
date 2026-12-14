import Link from "next/link";
import { Compass, Home, Calendar } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[85vh] flex items-center justify-center px-6 py-24">
      <div className="max-w-lg w-full bg-slate-900 border border-slate-800 rounded-2xl p-8 sm:p-10 text-center shadow-2xl space-y-5">
        <div className="w-16 h-16 rounded-full bg-slate-950 border border-slate-800 flex items-center justify-center text-sky-400 mx-auto">
          <Compass className="w-8 h-8" />
        </div>
        <span className="text-xs font-bold tracking-[0.25em] text-sky-400 uppercase block">
          Page Not Found • 404
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-white">
          Lost on campus?
        </h1>
        <p className="text-sm text-slate-400">
          The page you are looking for moved or does not exist.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 bg-sky-500 text-slate-950 text-xs font-bold rounded-xl"
          >
            <Home className="w-4 h-4" />
            <span>Buddy Connect Home</span>
          </Link>
          <Link
            href="/events"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 bg-slate-800 text-white text-xs font-semibold rounded-xl"
          >
            <Calendar className="w-4 h-4" />
            <span>Browse Activities</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
