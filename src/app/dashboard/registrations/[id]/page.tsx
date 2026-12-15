import { notFound } from "next/navigation";
import Link from "next/link";
import { requireAuth } from "@/lib/auth/permissions";
import { getMyBuddyConnectData } from "@/db/queries/registrations";
import { QrPassCard } from "@/components/buddy/qr-pass-card";
import { ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function DashboardRegistrationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireAuth();
  const data = await getMyBuddyConnectData(user.id);
  const reg = data.registrations.find((r) => r.id === id);

  if (!reg) notFound();

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/registrations"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E5BE45] uppercase tracking-wider hover:underline"
      >
        <ArrowLeft className="w-4 h-4" /> Back to My Passes
      </Link>
      <QrPassCard registration={reg} />
    </div>
  );
}
