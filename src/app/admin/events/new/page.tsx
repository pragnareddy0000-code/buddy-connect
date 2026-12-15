import Link from "next/link";
import { EventCreateForm } from "./event-form";
import { ArrowLeft } from "lucide-react";

export default function AdminNewEventPage() {
  return (
    <div className="space-y-6">
      <Link
        href="/admin/events"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FB923C] uppercase tracking-wider hover:underline"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Events
      </Link>

      <div>
        <span className="text-xs font-bold uppercase tracking-[0.25em] text-[#FB923C]">
          Draft Activity
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#F8FAFF] mt-1">
          Create Buddy Connect Activity
        </h1>
      </div>

      <EventCreateForm />
    </div>
  );
}
