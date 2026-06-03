"use client";

import { useState } from "react";
import type { Reflection } from "@/types/reflection";
import ReflectionForm from "./ReflectionForm";
import ReflectionsTable from "@/components/ReflectionsTable";
import { localTodayString } from "@/lib/dates";

interface ReflectionsClientProps {
  initialReflections: Reflection[];
}

export default function ReflectionsClient({ initialReflections }: ReflectionsClientProps) {
  const [reflections, setReflections] = useState<Reflection[]>(initialReflections);

  const today = localTodayString();
  const todayEntries = reflections.filter((r) => r.reflectionDate === today);
  const pastEntries  = reflections.filter((r) => r.reflectionDate !== today);

  function handleCreated(reflection: Reflection) {
    setReflections((prev) =>
      [reflection, ...prev].sort(
        (a, b) =>
          new Date(b.reflectionDate).getTime() - new Date(a.reflectionDate).getTime()
      )
    );
  }

  function handleDeleted(id: string) {
    setReflections((prev) => prev.filter((r) => r.id !== id));
  }

  function handleUpdated(updated: Reflection) {
    setReflections((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
  }

  return (
    <div className="space-y-10">

      {/* ── New Reflection Form ── */}
      <ReflectionForm onCreated={handleCreated} />

      {/* ── Today's Entries ── */}
      {todayEntries.length > 0 && (
        <section>
          <div className="flex items-center gap-3 mb-4">
            <h2
              className="font-display font-bold"
              style={{ fontFamily: "Manrope, sans-serif", fontSize: "20px",
                color: "var(--ll-on-surface)" }}
            >
              Today&apos;s Journal Entries
            </h2>
            <span
              className="px-2.5 py-0.5 rounded-full text-xs font-bold"
              style={{ background: "var(--ll-primary-container)",
                color: "var(--ll-on-primary-container)",
                fontFamily: "Plus Jakarta Sans, sans-serif" }}
            >
              {todayEntries.length}
            </span>
          </div>
          <ReflectionsTable
            reflections={todayEntries}
            onDeleted={handleDeleted}
            onUpdated={handleUpdated}
          />
        </section>
      )}

      {/* ── All Past Entries ── */}
      {pastEntries.length > 0 && (
        <section>
          <h2
            className="font-display font-bold mb-4"
            style={{ fontFamily: "Manrope, sans-serif", fontSize: "20px",
              color: "var(--ll-on-surface)" }}
          >
            Past Entries
            <span
              className="ml-2 text-sm font-normal"
              style={{ color: "var(--ll-outline)" }}
            >
              ({pastEntries.length})
            </span>
          </h2>
          <ReflectionsTable
            reflections={pastEntries}
            onDeleted={handleDeleted}
            onUpdated={handleUpdated}
          />
        </section>
      )}

      {/* Empty state */}
      {reflections.length === 0 && (
        <div className="text-center py-16" style={{ color: "var(--ll-outline)" }}>
          <p className="text-base">No reflections yet.</p>
          <p className="text-sm mt-1">Add your first one above, or tap Start Pulse on the dashboard.</p>
        </div>
      )}

    </div>
  );
}
