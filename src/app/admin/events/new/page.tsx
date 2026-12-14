import Link from "next/link";
import { EventCreateForm } from "./event-form";
import { ArrowLeft } from "lucide-react";

export default function AdminNewEventPage() {
  return (
    <div className="space-y-6">
      <Link
        href="/admin/events"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-400 hover:underline"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Events
      </Link>

      <div>
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-sky-400">
          Draft Activity
        </span>
        <h1 className="font-serif text-3xl font-bold text-white mt-1">
          Create Buddy Connect Activity
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          New activities start as hidden drafts. Assign coordinators and verify the IST schedule before publishing.
        </p>
      </div>

      <EventCreateForm />
    </div>
  );
}
