import { getReflections } from "@/lib/api";
import ReflectionsClient from "./ReflectionsClient";
import type { Reflection } from "@/types/reflection";

export default async function ReflectionsPage() {
  let reflections: Reflection[] = [];

  try {
    reflections = await getReflections();
  } catch {
    // Backend unavailable — client shows empty state
  }

  return (
    <div
      className="w-full max-w-5xl mx-auto px-6 py-8"
      style={{ background: "var(--ll-background)" }}
    >
      <div className="mb-8">
        <h1
          className="font-display font-bold"
          style={{
            fontFamily: "Manrope, sans-serif",
            fontSize: "clamp(28px, 5vw, 40px)",
            lineHeight: 1.2,
            letterSpacing: "-0.02em",
            color: "var(--ll-on-surface)",
          }}
        >
          Daily Reflection
        </h1>
        <p
          style={{
            fontFamily: "Plus Jakarta Sans, sans-serif",
            fontSize: "17px",
            color: "var(--ll-on-surface-variant)",
            marginTop: "6px",
          }}
        >
          Log your mood, energy, stress, and journal for the day.
        </p>
      </div>

      <ReflectionsClient initialReflections={reflections} />
    </div>
  );
}
