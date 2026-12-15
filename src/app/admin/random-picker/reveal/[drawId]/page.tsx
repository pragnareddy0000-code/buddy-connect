import { notFound } from "next/navigation";
import Link from "next/link";
import { getDrawRevealData } from "@/db/queries/random-picker";
import { RevealStage } from "./reveal-stage";
import { ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function DrawRevealPage({
  params,
}: {
  params: Promise<{ drawId: string }>;
}) {
  const { drawId } = await params;
  const data = await getDrawRevealData(drawId);
  if (!data) notFound();

  const activeSelections = data.winners.filter((w) => w.status === "SELECTED");

  return (
    <div className="space-y-6">
      <Link
        href="/admin/random-picker"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E5BE45] uppercase tracking-wider hover:underline"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Random Picker
      </Link>

      <RevealStage
        seriesTitle={data.seriesTitle}
        eligibleCount={data.eligibleCount}
        winners={activeSelections.map((w) => ({
          id: w.id,
          selectionOrder: w.selectionOrder,
          name: w.name,
          registrationCode: w.registrationCode,
        }))}
      />
    </div>
  );
}
