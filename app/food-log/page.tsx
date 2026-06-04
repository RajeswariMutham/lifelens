import { getFoodLogsToday } from "@/lib/api";
import FoodLogClient from "./FoodLogClient";
import type { FoodLogEntry } from "@/lib/api";

export default async function FoodLogPage() {
  let logs: FoodLogEntry[] = [];
  try {
    logs = await getFoodLogsToday();
  } catch {
    // Backend unavailable
  }

  return (
    <div
      className="flex-1 w-full max-w-5xl mx-auto px-5 py-8"
      style={{ background: "var(--ll-background)" }}
    >
      <FoodLogClient initialLogs={logs} />
    </div>
  );
}
