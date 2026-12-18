import Link from "next/link";
import { requireVerifiedAuth } from "@/lib/auth/permissions";
import { REGISTRATIONS_COMING_SOON } from "@/config/site";
import { getPublishedEventsWithDetails } from "@/db/queries/events";
import { getMyBuddyConnectData } from "@/db/queries/registrations";
import { logoutAction } from "@/actions/auth";
import { MultiRegisterForm } from "./multi-register-form";
import {
  DashboardSidebar,
  type SidebarLink,
} from "@/components/dashboard/dashboard-sidebar";

export const dynamic = "force-dynamic";

export default async function RegisterActivitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ activity?: string }>;
}) {
  const session = await requireVerifiedAuth();
  const { activity } = await searchParams;

  if (session.user.role === "ADMIN") {
    return (
      <div className="min-h-screen bg-[#0B162C] text-[#F8FAFF] flex items-center justify-center p-6">
        <div className="max-w-md w-full p-8 rounded-2xl bg-[#132242] border border-[#3B82F6]/30 text-center space-y-4">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#FB923C]">
            Admin Account
          </span>
          <h1 className="font-serif text-2xl font-bold text-[#F8FAFF]">
            Registration Disabled for Admins
          </h1>
          <p className="text-sm text-[#F8FAFF]/70">
            Administrator accounts manage events and cannot register for activities.
          </p>
          <Link
            href="/admin"
            className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-[#F8FAFF] border border-[#FB923C]/40 font-bold text-xs uppercase tracking-wider transition-colors"
          >
            Back to Admin Control Center →
          </Link>
        </div>
      </div>
    );
  }

  const [publishedEvents, myData] = await Promise.all([
    getPublishedEventsWithDetails(),
    getMyBuddyConnectData(session.user.id),
  ]);

  const confirmedRegs = myData.registrations.filter((r) => r.status === "CONFIRMED");

  const links: SidebarLink[] = [
    { label: "My Buddy Connect", href: "/dashboard", iconName: "dashboard" },
    { label: "Register Activities", href: "/register", iconName: "events" },
    { label: "My Passes", href: "/dashboard/registrations", iconName: "qr" },
    { label: "Certificates", href: "/dashboard/certificates", iconName: "certificates" },
    { label: "Profile", href: "/dashboard/profile", iconName: "profile" },
  ];

  const extraLinks: SidebarLink[] = [];
  if (
    session.user.role === "FACULTY_COORDINATOR" ||
    session.user.role === "STUDENT_COORDINATOR"
  ) {
    extraLinks.push({
      label: "Coordinator Portal →",
      href: "/coordinator",
      iconName: "coordinator",
    });
  }

  return (
    <div className="min-h-screen bg-[#0B162C] text-[#F8FAFF] flex flex-col md:flex-row">
      <DashboardSidebar
        portalTitle="MY BUDDY CONNECT"
        portalBadge="Student"
        user={{
          name: session.user.name,
          role: session.user.role,
          department: session.user.department,
          institution: session.user.institution,
        }}
        links={links}
        extraLinks={extraLinks}
        logoutAction={logoutAction}
      />
      <main className="flex-1 min-w-0 w-full p-4 sm:p-6 md:p-8 lg:p-10 overflow-y-auto">
        <div className="max-w-5xl mx-auto w-full space-y-8">
        <div className="border-b border-[#3B82F6]/25 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.25em] text-[#FB923C]">
              Free Individual Registration
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#F8FAFF] mt-1">
              Register for Buddy Connect
            </h1>
          </div>
          <Link
            href="/dashboard"
            className="text-xs font-semibold text-[#FB923C] hover:underline shrink-0"
          >
            Go to My Buddy Connect →
          </Link>
        </div>

        {REGISTRATIONS_COMING_SOON ? (
          <div className="p-8 sm:p-10 rounded-2xl bg-[#132242] border border-[#3B82F6]/30 text-center space-y-4">
            <span className="inline-block px-4 py-1.5 rounded-full bg-[#EA580C]/20 border border-[#FB923C]/40 text-[#FB923C] text-xs font-bold uppercase tracking-[0.2em]">
              Coming Soon
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#F8FAFF]">
              Registrations Coming Soon
            </h2>
            <p className="text-sm text-[#F8FAFF]/75 max-w-lg mx-auto">
              Activity registrations are currently closed and will open soon. You can explore the published activities or return to My Buddy Connect.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center min-h-[44px] px-6 rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-[#F8FAFF] border border-[#FB923C]/40 text-xs font-bold uppercase tracking-wider transition-colors"
              >
                Go to My Buddy Connect →
              </Link>
              <Link
                href="/events"
                className="inline-flex items-center justify-center min-h-[44px] px-6 rounded-full bg-[#0B162C] border border-[#3B82F6]/30 text-[#F8FAFF] hover:border-[#FB923C] text-xs font-semibold uppercase tracking-wider transition-colors"
              >
                Explore Activities
              </Link>
            </div>
          </div>
        ) : publishedEvents.length === 0 ? (
          <div className="p-8 rounded-2xl bg-[#132242] border border-[#3B82F6]/25 text-center space-y-3">
            <p className="text-sm text-[#F8FAFF]/75">
              No activities are currently open for registration.
            </p>
            <Link
              href="/"
              className="inline-flex items-center justify-center min-h-[44px] px-6 rounded-full bg-[#0B162C] border border-[#3B82F6]/30 text-[#F8FAFF] hover:border-[#FB923C] text-xs font-semibold uppercase tracking-wider"
            >
              Back to Home
            </Link>
          </div>
        ) : (
          <MultiRegisterForm
            events={publishedEvents.map((e) => {
              const now = new Date();
              return {
                id: e.id,
                slug: e.slug,
                title: e.title,
                venue: e.venue,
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
        </div>
      </main>
    </div>
  );
}
