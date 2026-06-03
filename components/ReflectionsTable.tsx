"use client";

import { useState } from "react";
import type { Reflection } from "@/types/reflection";
import { deleteReflection } from "@/lib/api";
import { formatDate, formatDateTime } from "@/lib/dates";
import MoodBadge from "./MoodBadge";

interface ReflectionsTableProps {
  reflections: Reflection[];
  onDeleted: (id: string) => void;
  onUpdated: (reflection: Reflection) => void;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function ScorePill({ label, value, color }: {
  label: string; value: number | null | undefined; color: string;
}) {
  if (value == null) return null;
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${color}`}>
      {label} {value}
    </span>
  );
}

function InsightPanel({ reflection }: { reflection: Reflection }) {
  const {
    aiSummary, aiMoodScore, aiEnergyScore, aiStressScore,
    aiKeyObservations, summarizedAt,
  } = reflection;

  const observations: string[] = Array.isArray(aiKeyObservations) ? aiKeyObservations : [];

  return (
    <div className="mt-3 rounded-2xl p-4 space-y-3"
      style={{ background: "rgba(83,99,70,0.07)", border: "1px solid rgba(83,99,70,0.18)" }}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
            stroke="var(--ll-primary)" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round"
              d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3
                 m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547
                 A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531
                 c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
          </svg>
          <span className="text-xs font-bold uppercase tracking-wide"
            style={{ color: "var(--ll-primary)", fontFamily: "Plus Jakarta Sans, sans-serif" }}>
            AI Analysis
          </span>
        </div>
        {summarizedAt && (
          <span className="text-xs" style={{ color: "var(--ll-outline)" }}>
            {formatDateTime(summarizedAt)}
          </span>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <ScorePill label="Mood"   value={aiMoodScore}   color="bg-green-100 text-green-700" />
        <ScorePill label="Energy" value={aiEnergyScore} color="bg-blue-100 text-blue-700" />
        <ScorePill label="Stress" value={aiStressScore} color="bg-rose-100 text-rose-700" />
      </div>

      {aiSummary && (
        <p className="text-sm leading-relaxed"
          style={{ color: "var(--ll-on-surface)", fontFamily: "Plus Jakarta Sans, sans-serif" }}>
          {aiSummary}
        </p>
      )}

      {observations.length > 0 && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide mb-1.5"
            style={{ color: "var(--ll-primary)" }}>
            Key Observations
          </p>
          <ul className="space-y-1">
            {observations.map((obs, i) => (
              <li key={i} className="flex items-start gap-2 text-sm"
                style={{ color: "var(--ll-on-surface-variant)" }}>
                <span className="mt-1.5 w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ background: "var(--ll-primary)" }} />
                {obs}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function ReflectionsTable({
  reflections,
  onDeleted,
  onUpdated: _onUpdated, // kept in interface for future use
}: ReflectionsTableProps) {
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function handleDelete(id: string) {
    setDeletingId(id);
    try {
      await deleteReflection(id);
      onDeleted(id);
    } finally {
      setDeletingId(null);
    }
  }

  if (reflections.length === 0) {
    return (
      <div className="text-center py-12"
        style={{ color: "var(--ll-outline)" }}>
        <svg className="w-12 h-12 mx-auto mb-3 opacity-40" fill="none"
          viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0
               01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        <p className="text-sm">No reflections yet. Add your first one above.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {reflections.map((r) => (
        <div
          key={r.id}
          className="glass-card atmospheric-shadow rounded-2xl p-5 transition-shadow"
          style={{ borderRadius: "20px" }}
        >
          {/* Date + user scores */}
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-semibold"
                style={{ color: "var(--ll-on-surface)", fontFamily: "Manrope, sans-serif" }}>
                {formatDate(r.reflectionDate)}
              </p>
              <p className="text-xs mt-0.5"
                style={{ color: "var(--ll-outline)" }}>
                {formatDateTime(r.createdAt)}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
              <span className="text-xs mr-1" style={{ color: "var(--ll-outline)" }}>
                You rated:
              </span>
              <MoodBadge value={r.moodLevel} />
              <MoodBadge value={r.energyLevel} />
              <MoodBadge value={r.stressLevel} />
            </div>
          </div>

          {/* Journal text */}
          {r.journalText ? (
            <p className="mt-3 text-sm leading-relaxed line-clamp-3"
              style={{ color: "var(--ll-on-surface-variant)",
                fontFamily: "Plus Jakarta Sans, sans-serif" }}>
              {r.journalText}
            </p>
          ) : (
            <p className="mt-3 text-sm italic"
              style={{ color: "var(--ll-outline)" }}>
              No journal text
            </p>
          )}

          {/* AI insight panel — shown automatically when summary exists */}
          {r.aiSummary && <InsightPanel reflection={r} />}

          {/* Delete action */}
          <div className="mt-4 pt-3 flex justify-end"
            style={{ borderTop: "1px solid var(--ll-outline-variant)" }}>
            <button
              type="button"
              onClick={() => handleDelete(r.id)}
              disabled={deletingId === r.id}
              className="hover:opacity-70 transition-opacity disabled:opacity-40"
              title="Delete reflection"
              style={{ color: "var(--ll-outline)" }}
            >
              {deletingId === r.id ? (
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10"
                    stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24"
                  stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round"
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0
                       01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0
                       00-1 1v3M4 7h16" />
                </svg>
              )}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
