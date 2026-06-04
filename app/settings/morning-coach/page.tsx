import { getMorningCoachSettings } from "@/lib/api";
import type { MorningCoachSettings } from "@/types/morningCoach";
import MorningCoachSettingsClient from "./MorningCoachSettingsClient";

export default async function MorningCoachSettingsPage() {
  let settings: MorningCoachSettings | null = null;
  try {
    settings = await getMorningCoachSettings();
  } catch {
    // Backend unavailable — client renders with defaults
  }

  return (
    <div
      className="flex-1 w-full max-w-2xl mx-auto px-5 py-8"
      style={{ background: "var(--ll-background)" }}
    >
      <MorningCoachSettingsClient initialSettings={settings} />
    </div>
  );
}
