import { requireAdmin } from "@/lib/auth/permissions";
import { getAdminRegisteredUsers } from "@/db/queries/dashboard";
import { RegisteredUsersView } from "@/components/dashboard/registered-users-view";

export const dynamic = "force-dynamic";

export default async function AdminRegisteredUsersPage() {
  await requireAdmin();
  const users = await getAdminRegisteredUsers();

  return (
    <RegisteredUsersView
      users={users}
      exportPath="/api/admin/registered-users/export"
    />
  );
}
