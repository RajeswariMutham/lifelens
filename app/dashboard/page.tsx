import { getReflections } from "@/lib/api";
import type { Reflection } from "@/types/reflection";
import DashboardClient from "./DashboardClient";

function getStreak(reflections: Reflection[]): number {
  if (reflections.length === 0) return 0;
  const sorted = [...reflections].sort(
    (a, b) => new Date(b.reflectionDate).getTime() - new Date(a.reflectionDate).getTime()
  );
  let streak = 1;
  for (let i = 1; i < sorted.length; i++) {
    const prev = new Date(sorted[i - 1].reflectionDate);
    const curr = new Date(sorted[i].reflectionDate);
    const diff = (prev.getTime() - curr.getTime()) / (1000 * 60 * 60 * 24);
    if (diff === 1) streak++;
    else break;
  }
  return streak;
}

export default async function DashboardPage() {
  let reflections: Reflection[] = [];

  try {
    reflections = await getReflections();
  } catch {
    // Backend unavailable — client will render with empty state
  }

  const streak = getStreak(reflections);

  return (
    <DashboardClient
      initialReflections={reflections}
      streak={streak}
    />
  );
}
