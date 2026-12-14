import Link from "next/link";
import { requireVerifiedAuth } from "@/lib/auth/permissions";
import { getPublishedEventsWithDetails } from "@/db/queries/events";
import { getMyBuddyConnectData } from "@/db/queries/registrations";
import { MultiRegisterForm } from "./multi-register-form";
import { Navbar } from "@/components/buddy/navbar";
import { Footer } from "@/components/buddy/footer";

export const dynamic = "force-dynamic";

export default async function RegisterActivitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ activity?: string }>;
}) {
  const session = await requireVerifiedAuth();
  const { activity } = await searchParams;

  const [publishedEvents, myData] = await Promise.all([
    getPublishedEventsWithDetails(),
    getMyBuddyConnectData(session.user.id),
  ]);

  const confirmedRegs = myData.registrations.filter((r) => r.status === "CONFIRMED");

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-50">
      <Navbar userRole={session.user.role} />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="border-b border-slate-800 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-sky-400">
              Free Individual Registration
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-white mt-1">
              Register for Buddy Connect
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Select one or more activities. Timing conflicts are flagged before submission, and available seats confirm immediately.
            </p>
          </div>
          <Link
            href="/dashboard"
            className="text-xs font-semibold text-sky-400 hover:underline shrink-0"
          >
            Go to My Buddy Connect →
          </Link>
        </div>

        {publishedEvents.length === 0 ? (
          <div className="p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-3">
            <p className="text-sm text-slate-300">
              No activities are currently open for registration.
            </p>
            <Link
              href="/"
              className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-xl bg-slate-800 text-white text-xs font-semibold"
            >
              Back to Home
            </Link>
          </div>
        ) : (
          <MultiRegisterForm
            user={session.user}
            existingOrigin={myData.travelOrigin}
            events={publishedEvents.map((e) => {
              const now = new Date();
              return {
                id: e.id,
                slug: e.slug,
                title: e.title,
                venue: e.venue,
                capacity: e.capacity,
                remainingSeats: e.remainingSeats,
                isWindowOpen: now >= e.registrationOpen && now <= e.registrationClose,
                schedules: e.schedules.map((s) => ({
                  id: s.id,
                  startTime: s.startTime.toISOString(),
                  endTime: s.endTime.toISOString(),
                  sessionLabel: s.sessionLabel,
                  venue: s.venue,
                })),
              };
            })}
            confirmedEventIds={confirmedRegs.map((r) => r.event.id)}
            confirmedSchedules={confirmedRegs.flatMap((r) =>
              r.schedules.map((s) => ({
                eventId: r.event.id,
                eventTitle: r.event.title,
                startTime: s.startTime.toISOString(),
                endTime: s.endTime.toISOString(),
              }))
            )}
            preselectSlug={activity || null}
          />
        )}
      </main>
      <Footer />
    </div>
  );
}
