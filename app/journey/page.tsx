import { getReflections } from "@/lib/api";
import JourneyClient from "./JourneyClient";
import type { Reflection } from "@/types/reflection";

export default async function JourneyPage() {
  let reflections: Reflection[] = [];
  try {
    reflections = await getReflections();
  } catch {
    // Backend unavailable
  }

  return (
    <div
      className="flex-1 w-full max-w-2xl mx-auto px-5 py-8"
      style={{ background: "var(--ll-background)" }}
    >
      <JourneyClient initialReflections={reflections} />
    </div>
  );
}
