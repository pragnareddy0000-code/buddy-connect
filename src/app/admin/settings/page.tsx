import { getProgramSettings } from "@/db/queries/events";
import { SettingsForm } from "./settings-form";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const settings = await getProgramSettings();

  return (
    <div className="space-y-8 max-w-3xl">
      <div className="border-b border-[#3B82F6]/25 pb-6">
        <span className="text-xs font-bold uppercase tracking-[0.25em] text-[#FB923C]">
          Buddy Connect 2026
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#F8FAFF] mt-1">
          Program &amp; Campus Settings
        </h1>
      </div>

      <SettingsForm settings={settings} />
    </div>
  );
}
