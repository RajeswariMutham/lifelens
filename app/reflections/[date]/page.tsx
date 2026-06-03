import Link from "next/link";
import { getReflectionsByDate } from "@/lib/api";
import type { Reflection } from "@/types/reflection";
import ReflectionDateClient from "./ReflectionDateClient";

interface Props {
  params: Promise<{ date: string }>;
}

export default async function ReflectionDatePage({ params }: Props) {
  const { date } = await params;

  let reflections: Reflection[] = [];
  let fetchError = false;

  try {
    reflections = await getReflectionsByDate(date);
  } catch {
    fetchError = true;
  }

  return (
    <div
      className="flex-1 w-full max-w-2xl mx-auto px-5 py-6"
      style={{ background: "var(--ll-background)" }}
    >
      {/* Back navigation */}
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 mb-8 hover:opacity-70 transition-opacity"
        style={{
          fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 14,
          fontWeight: 600, color: "var(--ll-on-surface-variant)",
          textDecoration: "none",
        }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 18l-6-6 6-6" />
        </svg>
        Back to Dashboard
      </Link>

      {/* Backend error banner */}
      {fetchError && (
        <div
          className="mb-6 rounded-2xl px-4 py-3 text-sm"
          style={{
            background: "var(--ll-error-container)",
            color: "var(--ll-on-error-container)",
            border: "1px solid rgba(186,26,26,0.2)",
          }}
        >
          Could not load reflections. Make sure the backend API is running.
        </div>
      )}

      <ReflectionDateClient date={date} reflections={reflections} />
    </div>
  );
}
