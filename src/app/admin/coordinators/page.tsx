import { db } from "@/db";
import { profiles, eventCoordinators, events } from "@/db/schema";
import { asc, eq } from "drizzle-orm";
import { AccountRoleRow } from "./coordinator-controls";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function AdminCoordinatorsPage() {
  const allProfiles = await db
    .select()
    .from(profiles)
    .orderBy(asc(profiles.role), asc(profiles.name));

  const assignments = await db
    .select({
      userId: eventCoordinators.userId,
      slot: eventCoordinators.slot,
      duty: eventCoordinators.duty,
      eventId: events.id,
      eventTitle: events.title,
      eventStatus: events.status,
    })
    .from(eventCoordinators)
    .innerJoin(events, eq(eventCoordinators.eventId, events.id));

  const assignmentsByUser = new Map<string, typeof assignments>();
  for (const a of assignments) {
    const list = assignmentsByUser.get(a.userId) || [];
    list.push(a);
    assignmentsByUser.set(a.userId, list);
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-800 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-sky-400">
            Staffing &amp; Roles
          </span>
          <h1 className="font-serif text-3xl font-bold text-white mt-1">
            Coordinators &amp; Account Roles
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Approve accounts as Faculty or Student Coordinators, then assign them per activity. Disabling or demoting an assigned coordinator automatically checks published activity rules.
          </p>
        </div>

        <Link
          href="/admin/events"
          className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold inline-flex items-center"
        >
          Assign to Activities →
        </Link>
      </div>

      {allProfiles.length === 0 ? (
        <div className="p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center text-sm text-slate-400">
          No user accounts have signed in yet.
        </div>
      ) : (
        <div className="space-y-3">
          {allProfiles.map((p) => (
            <AccountRoleRow
              key={p.id}
              profile={p}
              assignedEvents={assignmentsByUser.get(p.id) || []}
            />
          ))}
        </div>
      )}
    </div>
  );
}
