import { requireAuth } from "@/lib/auth/permissions";
import { getMyBuddyConnectData } from "@/db/queries/registrations";
import { ProfileForms } from "./profile-form";

export const dynamic = "force-dynamic";

export default async function DashboardProfilePage() {
  const user = await requireAuth();
  const data = await getMyBuddyConnectData(user.id);

  return (
    <div className="space-y-8 max-w-3xl">
      <div className="border-b border-slate-800 pb-5">
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-sky-400">
          Student Account
        </span>
        <h1 className="font-serif text-3xl font-bold text-white mt-1">
          Profile &amp; Travel Origin
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Keep your student details up to date and optionally provide your starting town/PIN for the distance draw.
        </p>
      </div>

      <ProfileForms user={user} travelOrigin={data.travelOrigin} />
    </div>
  );
}
