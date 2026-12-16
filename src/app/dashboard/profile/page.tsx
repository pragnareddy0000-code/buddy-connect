import { requireAuth } from "@/lib/auth/permissions";
import { db } from "@/db";
import { institutionFriends } from "@/db/schema";
import { asc, eq } from "drizzle-orm";
import { ProfileForms } from "./profile-form";

export const dynamic = "force-dynamic";

export default async function DashboardProfilePage() {
  const user = await requireAuth();
  const [friend] = await db
    .select()
    .from(institutionFriends)
    .where(eq(institutionFriends.participantId, user.id))
    .orderBy(asc(institutionFriends.createdAt))
    .limit(1);

  return (
    <div className="space-y-8">
      <div className="border-b border-[#3B82F6]/25 pb-5">
        <span className="text-xs font-bold uppercase tracking-[0.25em] text-[#FB923C]">
          Student Account
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#F8FAFF] mt-1">
          Profile
        </h1>
      </div>

      <ProfileForms user={user} friend={friend || null} />
    </div>
  );
}
