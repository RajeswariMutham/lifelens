import { getOuraDebugInfo } from "@/lib/api";
import type { OuraDebugInfo } from "@/types/ouraDebug";
import OuraDebugClient from "./OuraDebugClient";

export default async function OuraDebugPage() {
  let info: OuraDebugInfo | null = null;
  let loadError: string | null = null;
  try {
    info = await getOuraDebugInfo();
  } catch (err) {
    loadError = err instanceof Error ? err.message : "Could not load Oura debug info";
  }

  return (
    <div
      className="flex-1 w-full max-w-2xl mx-auto px-4 sm:px-5 py-6 sm:py-8"
      style={{ background: "var(--ll-background)" }}
    >
      <OuraDebugClient initialInfo={info} initialError={loadError} />
    </div>
  );
}
