"use client";

import Link from "next/link";
import type { Reflection } from "@/types/reflection";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatDate(dateStr: string): string {
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  const d = new Date(dateStr + "T00:00:00");

  const toKey = (dt: Date) =>
    `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;

  if (toKey(d) === toKey(today))     return "Today";
  if (toKey(d) === toKey(yesterday)) return "Yesterday";

  return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}

function formatMonthYear(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

function scoreColor(score: number | null): string {
  if (score == null) return "var(--ll-outline)";
  if (score >= 7) return "var(--ll-primary)";
  if (score >= 4) return "var(--ll-tertiary)";
  return "#e05c5c";
}

function ScoreChip({ label, value }: { label: string; value: number | null }) {
  if (value == null) return null;
  const color = scoreColor(value);
  return (
    <span
      className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold"
      style={{ background: `${color}15`, color, fontFamily: "Plus Jakarta Sans, sans-serif" }}
    >
      {label} {value}
    </span>
  );
}

// ─── Day card ─────────────────────────────────────────────────────────────────

interface DayGroup {
  date: string;
  reflections: Reflection[];
}

function DayCard({ group }: { group: DayGroup }) {
  const { date, reflections } = group;
  const first = reflections[0];
  const hasScores = first.moodLevel != null || first.energyLevel != null || first.stressLevel != null;
  const snippet = first.journalText
    ? first.journalText.length > 120
      ? first.journalText.slice(0, 120) + "…"
      : first.journalText
    : null;

  return (
    <Link href={`/reflections/${date}`} className="block group">
      <div
        className="rounded-2xl p-4 transition-all duration-200 group-hover:shadow-md"
        style={{
          background: "var(--ll-surface-container-low)",
          border: "1px solid var(--ll-outline-variant)",
        }}
      >
        <div className="flex items-start justify-between gap-3 mb-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span style={{ fontFamily: "Manrope, sans-serif", fontWeight: 700, fontSize: 15, color: "var(--ll-on-surface)" }}>
              {formatDate(date)}
            </span>
            <span
              className="px-2 py-0.5 rounded-full text-xs font-semibold"
              style={{ background: "var(--ll-primary-container)", color: "var(--ll-on-primary-container)", fontFamily: "Plus Jakarta Sans, sans-serif" }}
            >
              {reflections.length} {reflections.length === 1 ? "entry" : "entries"}
            </span>
          </div>
          <svg className="w-4 h-4 shrink-0 mt-0.5 opacity-40 group-hover:opacity-70 transition-opacity"
            style={{ color: "var(--ll-outline)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 18l6-6-6-6" />
          </svg>
        </div>

        {hasScores && (
          <div className="flex flex-wrap gap-1.5 mb-2">
            <ScoreChip label="M" value={first.moodLevel} />
            <ScoreChip label="E" value={first.energyLevel} />
            <ScoreChip label="S" value={first.stressLevel} />
          </div>
        )}

        {snippet && (
          <p
            className="line-clamp-2"
            style={{
              fontFamily: "Plus Jakarta Sans, sans-serif",
              fontSize: 13,
              color: "var(--ll-on-surface-variant)",
              lineHeight: 1.6,
              fontStyle: "italic",
            }}
          >
            &ldquo;{snippet}&rdquo;
          </p>
        )}
      </div>
    </Link>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

interface Props {
  initialReflections: Reflection[];
}

export default function JourneyClient({ initialReflections }: Props) {
  // Group by date, sort most recent first
  const grouped: DayGroup[] = Object.values(
    initialReflections.reduce<Record<string, DayGroup>>((acc, r) => {
      if (!acc[r.reflectionDate]) {
        acc[r.reflectionDate] = { date: r.reflectionDate, reflections: [] };
      }
      acc[r.reflectionDate].reflections.push(r);
      return acc;
    }, {})
  ).sort((a, b) => (a.date > b.date ? -1 : 1));

  const totalEntries = initialReflections.length;
  const totalDays    = grouped.length;

  // Group days by month for separators
  let lastMonth = "";

  return (
    <div className="space-y-6">

      {/* ── Header ── */}
      <section className="fade-up">
        <h1 style={{ fontFamily: "Manrope, sans-serif", fontWeight: 800, fontSize: "clamp(26px,5vw,36px)", lineHeight: 1.15, letterSpacing: "-0.02em", color: "var(--ll-on-surface)" }}>
          Your Journey
        </h1>
        <p style={{ fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 15, color: "var(--ll-on-surface-variant)", marginTop: 5 }}>
          Every reflection you&apos;ve recorded
        </p>
        {totalDays > 0 && (
          <div className="flex items-center gap-3 mt-3">
            <span className="px-3 py-1 rounded-full text-xs font-semibold"
              style={{ background: "rgba(83,99,70,0.1)", color: "var(--ll-primary)", fontFamily: "Plus Jakarta Sans, sans-serif" }}>
              {totalDays} {totalDays === 1 ? "day" : "days"}
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-semibold"
              style={{ background: "rgba(83,99,70,0.1)", color: "var(--ll-primary)", fontFamily: "Plus Jakarta Sans, sans-serif" }}>
              {totalEntries} {totalEntries === 1 ? "reflection" : "reflections"}
            </span>
          </div>
        )}
      </section>

      {/* ── Empty state ── */}
      {totalDays === 0 && (
        <div
          className="fade-up-2 rounded-3xl px-6 py-8 text-center"
          style={{ background: "var(--ll-surface-container-low)", border: "1px dashed var(--ll-outline-variant)" }}
        >
          <svg className="w-12 h-12 mx-auto mb-4" style={{ color: "var(--ll-outline-variant)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round"
              d="M12 6.5C10 4.5 6 4 3 5v14c3-1 7-.5 9 2 2-2.5 6-3 9-2V5c-3-1-7-.5-9 1.5z" />
            <path strokeLinecap="round" d="M12 6.5v15" />
          </svg>
          <p style={{ fontFamily: "Manrope, sans-serif", fontSize: 18, fontWeight: 700, color: "var(--ll-on-surface)", marginBottom: 8 }}>
            Your journey starts today
          </p>
          <p style={{ fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 14, color: "var(--ll-on-surface-variant)", lineHeight: 1.65 }}>
            Head to the Today tab and record your first reflection. It will appear here.
          </p>
        </div>
      )}

      {/* ── Timeline ── */}
      {totalDays > 0 && (
        <div className="fade-up-2 space-y-2">
          {grouped.map((group) => {
            const month = formatMonthYear(group.date);
            const showSeparator = month !== lastMonth;
            lastMonth = month;
            return (
              <div key={group.date}>
                {showSeparator && (
                  <div className="flex items-center gap-3 py-3">
                    <span style={{ fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", color: "var(--ll-outline)" }}>
                      {month.toUpperCase()}
                    </span>
                    <div className="flex-1 h-px" style={{ background: "var(--ll-outline-variant)" }} />
                  </div>
                )}
                <DayCard group={group} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
