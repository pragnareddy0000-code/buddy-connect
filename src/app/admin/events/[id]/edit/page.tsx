import { notFound } from "next/navigation";
import Link from "next/link";
import { getEventAdminById } from "@/db/queries/events";
import { EventEditForm } from "./event-edit-form";
import { ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminEventEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ev = await getEventAdminById(id);
  if (!ev) notFound();

  return (
    <div className="space-y-6">
      <Link
        href={`/admin/events/${ev.id}`}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E5BE45] uppercase tracking-wider hover:underline"
      >
        <ArrowLeft className="w-4 h-4" /> Back to {ev.title}
      </Link>

      <div>
        <span className="text-xs font-bold uppercase tracking-[0.25em] text-[#E5BE45]">
          Edit Activity
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#FFF9EF] mt-1">
          {ev.title}
        </h1>
      </div>

      <EventEditForm event={ev} />
    </div>
  );
}
