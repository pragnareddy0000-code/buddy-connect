import { requireAuth } from "@/lib/auth/permissions";
import { ProfileForms } from "./profile-form";

export const dynamic = "force-dynamic";

export default async function DashboardProfilePage() {
  const user = await requireAuth();

  return (
    <div className="space-y-8 max-w-3xl">
      <div className="border-b border-[#D4A72C]/25 pb-5">
        <span className="text-xs font-bold uppercase tracking-[0.25em] text-[#E5BE45]">
          Student Account
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#FFF9EF] mt-1">
          Profile
        </h1>
      </div>

      <ProfileForms user={user} />
    </div>
  );
}
