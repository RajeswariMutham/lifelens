"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { generate30DaySummary, askLifeLens, sync30DaysOura } from "@/lib/api";
import type { Oura30DaySyncResponse } from "@/lib/api";
import type {
  ThirtyDayReviewResponse,
  ThirtyDaySummaryResponse,
  AskLifeLensResponse,
} from "@/types/review";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function round1(n: number | null | undefined): string {
  if (n == null) return "—";
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

function scoreColor(score: number | null | undefined): string {
  if (score == null) return "var(--ll-outline)";
  if (score >= 70) return "var(--ll-primary)";
  if (score >= 50) return "var(--ll-tertiary)";
  return "#e05c5c";
}

function minutesToLabel(mins: number | null | undefined): string {
  if (mins == null) return "—";
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

// ─── Metric Card ──────────────────────────────────────────────────────────────

function MetricCard({
  label,
  value,
  color,
  subtext,
  showBar,
  barPct,
}: {
  label: string;
  value: string;
  color: string;
  subtext?: string;
  showBar?: boolean;
  barPct?: number;
}) {
  return (
    <div
      className="flex flex-col rounded-2xl p-4"
      style={{
        background: "var(--ll-surface-container-low)",
        border: "1px solid var(--ll-outline-variant)",
      }}
    >
      <span
        style={{
          fontFamily: "Manrope, sans-serif",
          fontSize: 28,
          fontWeight: 800,
          color,
          lineHeight: 1,
        }}
      >
        {value}
      </span>
      <span
        style={{
          fontFamily: "Plus Jakarta Sans, sans-serif",
          fontSize: 11,
          fontWeight: 600,
          color: "var(--ll-on-surface-variant)",
          marginTop: 6,
          letterSpacing: "0.04em",
        }}
      >
        {label}
      </span>
      {subtext && (
        <span
          style={{
            fontFamily: "Plus Jakarta Sans, sans-serif",
            fontSize: 10,
            color: "var(--ll-outline)",
            marginTop: 2,
          }}
        >
          {subtext}
        </span>
      )}
      {showBar && barPct != null && (
        <div
          className="rounded-full overflow-hidden mt-3"
          style={{ height: 4, background: "var(--ll-surface-container-high)" }}
        >
          <div
            className="h-full rounded-full"
            style={{ width: `${Math.min(barPct, 100)}%`, background: color }}
          />
        </div>
      )}
    </div>
  );
}

// ─── Pattern List ─────────────────────────────────────────────────────────────

function PatternList({ title, items, color }: { title: string; items: string[]; color: string }) {
  if (!items?.length) return null;
  return (
    <div>
      <p
        style={{
          fontFamily: "Plus Jakarta Sans, sans-serif",
          fontSize: 11,
          fontWeight: 700,
          letterSpacing: "0.1em",
          color,
          marginBottom: 8,
        }}
      >
        {title}
      </p>
      <div className="space-y-1.5">
        {items.map((item, i) => (
          <div key={i} className="flex items-start gap-2">
            <span
              className="w-1.5 h-1.5 rounded-full shrink-0 mt-1.5"
              style={{ background: color }}
            />
            <p
              style={{
                fontFamily: "Plus Jakarta Sans, sans-serif",
                fontSize: 13,
                color: "var(--ll-on-surface-variant)",
                lineHeight: 1.6,
              }}
            >
              {item}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Spinner ──────────────────────────────────────────────────────────────────

function Spinner() {
  return (
    <svg
      className="w-5 h-5 animate-spin shrink-0"
      style={{ color: "var(--ll-primary)" }}
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
    </svg>
  );
}

// ─── Section Card wrapper ─────────────────────────────────────────────────────

function SectionCard({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="rounded-3xl overflow-hidden"
      style={{
        background: "var(--ll-surface-container-low)",
        border: "1px solid var(--ll-outline-variant)",
        boxShadow: "0 2px 4px rgba(0,0,0,0.04), 0 12px 32px rgba(83,99,70,0.08)",
      }}
    >
      <div style={{ height: 3, background: "linear-gradient(90deg, rgba(83,99,70,0.3), var(--ll-primary), rgba(102,89,121,0.4))" }} />
      {children}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

interface Props {
  initialReview: ThirtyDayReviewResponse | null;
}

export default function AskLifeLensClient({ initialReview }: Props) {
  const router = useRouter();

  const [syncLoading, setSyncLoading] = useState(false);
  const [syncResult, setSyncResult] = useState<Oura30DaySyncResponse | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [summary, setSummary] = useState<ThirtyDaySummaryResponse | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  const [question, setQuestion] = useState("");
  const [askLoading, setAskLoading] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);
  const [answer, setAnswer] = useState<AskLifeLensResponse | null>(null);

  const avgs = initialReview?.averages ?? null;

  async function handleSync30Days() {
    setSyncLoading(true);
    setSyncError(null);
    setSyncResult(null);
    try {
      const result = await sync30DaysOura();
      setSyncResult(result);
      router.refresh();
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : "Sync failed");
    } finally {
      setSyncLoading(false);
    }
  }

  async function handleGenerateSummary() {
    setSummaryLoading(true);
    setSummaryError(null);
    try {
      const result = await generate30DaySummary();
      setSummary(result);
    } catch (err) {
      setSummaryError(err instanceof Error ? err.message : "Failed to generate summary");
    } finally {
      setSummaryLoading(false);
    }
  }

  async function handleAsk() {
    const q = question.trim();
    if (!q) return;
    setAskLoading(true);
    setAskError(null);
    setAnswer(null);
    try {
      const result = await askLifeLens(q);
      setAnswer(result);
    } catch (err) {
      setAskError(err instanceof Error ? err.message : "Failed to get answer");
    } finally {
      setAskLoading(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      void handleAsk();
    }
  }

  return (
    <div className="space-y-6">

      {/* ── Page Header ── */}
      <section className="fade-up">
        <h1
          style={{
            fontFamily: "Manrope, sans-serif",
            fontWeight: 800,
            fontSize: "clamp(26px, 5vw, 36px)",
            lineHeight: 1.15,
            letterSpacing: "-0.02em",
            color: "var(--ll-on-surface)",
          }}
        >
          Ask LifeLens
        </h1>
        <p
          style={{
            fontFamily: "Plus Jakarta Sans, sans-serif",
            fontSize: 16,
            color: "var(--ll-on-surface-variant)",
            marginTop: 6,
          }}
        >
          Understand your last 30 days
        </p>
        {initialReview && (
          <p
            style={{
              fontFamily: "Plus Jakarta Sans, sans-serif",
              fontSize: 12,
              color: "var(--ll-outline)",
              marginTop: 4,
            }}
          >
            {initialReview.startDate} → {initialReview.endDate}
          </p>
        )}
      </section>

      {/* ── Metrics Section ── */}
      <section className="fade-up-2">
        <SectionCard>
          <div className="px-6 pt-5 pb-2">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M3 12h3l3-8 4 16 3-10 2 4h3"
                    stroke="var(--ll-primary)"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <h2
                  style={{
                    fontFamily: "Manrope, sans-serif",
                    fontWeight: 800,
                    fontSize: 18,
                    color: "var(--ll-on-surface)",
                  }}
                >
                  30-Day Averages
                </h2>
              </div>

              <div className="flex flex-col items-end gap-1">
                <button
                  type="button"
                  disabled={syncLoading}
                  onClick={handleSync30Days}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-opacity hover:opacity-80 disabled:opacity-40"
                  style={{
                    background: syncResult ? "rgba(83,99,70,0.12)" : "var(--ll-primary)",
                    color: syncResult ? "var(--ll-primary)" : "var(--ll-on-primary)",
                    fontFamily: "Plus Jakarta Sans, sans-serif",
                  }}
                >
                  {syncLoading ? (
                    <><Spinner />Syncing…</>
                  ) : syncResult ? (
                    <>✓ Synced</>
                  ) : (
                    <>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                        <path d="M4 12a8 8 0 018-8v2a6 6 0 100 12v2a8 8 0 01-8-8z" fill="currentColor" opacity="0.3"/>
                        <path d="M20 12a8 8 0 01-8 8v-2a6 6 0 000-12V4a8 8 0 018 8z" fill="currentColor"/>
                        <path d="M14 8l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
                      </svg>
                      Sync 30 Days
                    </>
                  )}
                </button>
                {syncResult && (
                  <span style={{ fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 10, color: "var(--ll-outline)" }}>
                    sleep {syncResult.sleepSaved} · readiness {syncResult.readinessSaved} · activity {syncResult.activitySaved} · stress {syncResult.stressSaved}
                  </span>
                )}
                {syncError && (
                  <span style={{ fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 10, color: "var(--ll-error)" }}>
                    {syncError}
                  </span>
                )}
              </div>
            </div>

            {avgs ? (
              <div className="space-y-3 pb-3">
                {/* Scores — 2 cols on mobile, 3 on sm+ */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <MetricCard
                    label="Avg Sleep Score"
                    value={round1(avgs.sleepScore)}
                    color={scoreColor(avgs.sleepScore)}
                    showBar
                    barPct={avgs.sleepScore ?? 0}
                    subtext={avgs.daysWithSleepData ? `${avgs.daysWithSleepData} days` : undefined}
                  />
                  <MetricCard
                    label="Avg Readiness"
                    value={round1(avgs.readinessScore)}
                    color={scoreColor(avgs.readinessScore)}
                    showBar
                    barPct={avgs.readinessScore ?? 0}
                  />
                  <MetricCard
                    label="Avg Activity"
                    value={round1(avgs.activityScore)}
                    color={scoreColor(avgs.activityScore)}
                    showBar
                    barPct={avgs.activityScore ?? 0}
                    subtext={avgs.daysWithActivityData ? `${avgs.daysWithActivityData} days` : undefined}
                  />
                </div>

                {/* Stress & Recovery — 2 cols always */}
                <div className="grid grid-cols-2 gap-3">
                  <MetricCard
                    label="Avg Stress"
                    value={minutesToLabel(avgs.stressMinutes)}
                    color="var(--ll-tertiary)"
                    subtext={avgs.daysWithStressData ? `${avgs.daysWithStressData} days` : undefined}
                  />
                  <MetricCard
                    label="Avg Recovery"
                    value={minutesToLabel(avgs.recoveryMinutes)}
                    color="var(--ll-primary)"
                  />
                </div>
              </div>
            ) : (
              <div className="pb-6">
                <p
                  style={{
                    fontFamily: "Plus Jakarta Sans, sans-serif",
                    fontSize: 14,
                    color: "var(--ll-outline)",
                    fontStyle: "italic",
                  }}
                >
                  No data available yet. Sync your Oura Ring to see 30-day averages.
                </p>
              </div>
            )}
          </div>
        </SectionCard>
      </section>

      {/* ── AI Summary Section ── */}
      <section className="fade-up-3">
        <SectionCard>
          <div className="px-6 pt-5 pb-6">
            <div className="flex items-start justify-between gap-3 mb-4 flex-wrap">
              <div className="flex items-center gap-2">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6z"
                    stroke="var(--ll-primary)"
                    strokeWidth="1.8"
                    strokeLinejoin="round"
                  />
                </svg>
                <h2
                  style={{
                    fontFamily: "Manrope, sans-serif",
                    fontWeight: 800,
                    fontSize: 18,
                    color: "var(--ll-on-surface)",
                  }}
                >
                  AI Summary
                </h2>
              </div>
              <button
                type="button"
                disabled={summaryLoading}
                onClick={handleGenerateSummary}
                className="touch-target flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-semibold transition-opacity hover:opacity-80 disabled:opacity-40 shrink-0"
                style={{
                  background: "var(--ll-primary)",
                  color: "var(--ll-on-primary)",
                  fontFamily: "Plus Jakarta Sans, sans-serif",
                }}
              >
                {summaryLoading ? (
                  <>
                    <Spinner />
                    Generating…
                  </>
                ) : (
                  <>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M12 3v3M12 18v3M4.22 4.22l2.12 2.12M17.66 17.66l2.12 2.12M3 12h3M18 12h3M4.22 19.78l2.12-2.12M17.66 6.34l2.12-2.12"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className="hidden sm:inline">Generate 30-Day Summary</span>
                    <span className="sm:hidden">Generate</span>
                  </>
                )}
              </button>
            </div>

            {summaryError && (
              <div
                className="rounded-2xl px-4 py-3 mb-4 text-sm"
                style={{
                  background: "var(--ll-error-container)",
                  color: "var(--ll-on-error-container)",
                  fontFamily: "Plus Jakarta Sans, sans-serif",
                }}
              >
                {summaryError}
              </div>
            )}

            {!summary && !summaryLoading && (
              <p
                style={{
                  fontFamily: "Plus Jakarta Sans, sans-serif",
                  fontSize: 14,
                  color: "var(--ll-outline)",
                  lineHeight: 1.65,
                }}
              >
                Generate a personalized AI analysis of your wellbeing trends, patterns, and focus areas over the last 30 days.
              </p>
            )}

            {summaryLoading && (
              <div className="flex items-center gap-3 py-2">
                <Spinner />
                <p
                  style={{
                    fontFamily: "Plus Jakarta Sans, sans-serif",
                    fontSize: 14,
                    color: "var(--ll-on-surface-variant)",
                  }}
                >
                  Analysing your last 30 days…
                </p>
              </div>
            )}

            {summary && !summaryLoading && (
              <div className="space-y-5">
                {summary.summary && (
                  <p
                    style={{
                      fontFamily: "Plus Jakarta Sans, sans-serif",
                      fontSize: 14,
                      lineHeight: 1.75,
                      color: "var(--ll-on-surface)",
                      borderLeft: "3px solid var(--ll-primary)",
                      paddingLeft: 12,
                    }}
                  >
                    {summary.summary}
                  </p>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <PatternList title="SLEEP PATTERNS" items={summary.sleepPatterns} color="var(--ll-primary)" />
                  <PatternList title="ENERGY PATTERNS" items={summary.energyPatterns} color="var(--ll-secondary)" />
                  <PatternList title="STRESS PATTERNS" items={summary.stressPatterns} color="var(--ll-tertiary)" />
                  <PatternList title="RECOVERY PATTERNS" items={summary.recoveryPatterns} color="var(--ll-primary)" />
                  <PatternList title="ACTIVITY PATTERNS" items={summary.activityPatterns} color="var(--ll-secondary)" />
                </div>

                {summary.suggestedFocusAreas?.length > 0 && (
                  <div>
                    <p
                      style={{
                        fontFamily: "Plus Jakarta Sans, sans-serif",
                        fontSize: 11,
                        fontWeight: 700,
                        letterSpacing: "0.1em",
                        color: "var(--ll-primary)",
                        marginBottom: 8,
                      }}
                    >
                      SUGGESTED FOCUS AREAS
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {summary.suggestedFocusAreas.map((area, i) => (
                        <span
                          key={i}
                          className="px-3 py-1 rounded-full text-xs font-semibold"
                          style={{
                            background: "var(--ll-primary-container)",
                            color: "var(--ll-on-primary-container)",
                            fontFamily: "Plus Jakarta Sans, sans-serif",
                          }}
                        >
                          {area}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {summary.generatedAt && (
                  <p
                    style={{
                      fontFamily: "Plus Jakarta Sans, sans-serif",
                      fontSize: 11,
                      color: "var(--ll-outline)",
                    }}
                  >
                    Generated {new Date(summary.generatedAt).toLocaleString(undefined, {
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </p>
                )}
              </div>
            )}
          </div>
        </SectionCard>
      </section>

      {/* ── Ask LifeLens Section ── */}
      <section className="fade-up-4">
        <SectionCard>
          <div className="px-6 pt-5 pb-6">
            <div className="flex items-center gap-2 mb-4">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path
                  d="M8 9h8M8 13h5M3 20.29V5a2 2 0 012-2h14a2 2 0 012 2v10a2 2 0 01-2 2H7l-4 3.29z"
                  stroke="var(--ll-primary)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <h2
                style={{
                  fontFamily: "Manrope, sans-serif",
                  fontWeight: 800,
                  fontSize: 18,
                  color: "var(--ll-on-surface)",
                }}
              >
                Ask LifeLens
              </h2>
            </div>

            <div className="space-y-3">
              <textarea
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="e.g. When did I sleep best this month? What's been causing my stress?"
                rows={3}
                className="w-full rounded-2xl px-4 py-3 resize-none outline-none transition-all"
                style={{
                  background: "var(--ll-surface-container)",
                  border: "1.5px solid var(--ll-outline-variant)",
                  color: "var(--ll-on-surface)",
                  fontFamily: "Plus Jakarta Sans, sans-serif",
                  fontSize: 14,
                  lineHeight: 1.6,
                }}
                onFocus={(e) => {
                  e.currentTarget.style.borderColor = "var(--ll-primary)";
                }}
                onBlur={(e) => {
                  e.currentTarget.style.borderColor = "var(--ll-outline-variant)";
                }}
              />

              <div className="flex items-center justify-between">
                <p
                  className="hidden sm:block"
                  style={{
                    fontFamily: "Plus Jakarta Sans, sans-serif",
                    fontSize: 11,
                    color: "var(--ll-outline)",
                  }}
                >
                  ⌘ Enter to ask
                </p>
                <button
                  type="button"
                  disabled={askLoading || !question.trim()}
                  onClick={handleAsk}
                  className="touch-target flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold transition-opacity hover:opacity-80 disabled:opacity-40 w-full sm:w-auto justify-center"
                  style={{
                    background: "var(--ll-primary)",
                    color: "var(--ll-on-primary)",
                    fontFamily: "Plus Jakarta Sans, sans-serif",
                  }}
                >
                  {askLoading ? (
                    <>
                      <Spinner />
                      Thinking…
                    </>
                  ) : (
                    <>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                        <path
                          d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      Ask
                    </>
                  )}
                </button>
              </div>
            </div>

            {askError && (
              <div
                className="rounded-2xl px-4 py-3 mt-4 text-sm"
                style={{
                  background: "var(--ll-error-container)",
                  color: "var(--ll-on-error-container)",
                  fontFamily: "Plus Jakarta Sans, sans-serif",
                }}
              >
                {askError}
              </div>
            )}

            {askLoading && (
              <div className="flex items-center gap-3 mt-4">
                <Spinner />
                <p
                  style={{
                    fontFamily: "Plus Jakarta Sans, sans-serif",
                    fontSize: 14,
                    color: "var(--ll-on-surface-variant)",
                  }}
                >
                  LifeLens is analysing your data…
                </p>
              </div>
            )}

            {answer && !askLoading && (
              <div className="mt-5 space-y-5">
                {answer.answer && (
                  <p
                    style={{
                      fontFamily: "Plus Jakarta Sans, sans-serif",
                      fontSize: 15,
                      lineHeight: 1.75,
                      color: "var(--ll-on-surface)",
                      borderLeft: "3px solid var(--ll-primary)",
                      paddingLeft: 12,
                    }}
                  >
                    {answer.answer}
                  </p>
                )}

                {answer.patterns?.length > 0 && (
                  <PatternList
                    title="PATTERNS IDENTIFIED"
                    items={answer.patterns}
                    color="var(--ll-secondary)"
                  />
                )}

                {answer.recommendations?.length > 0 && (
                  <div>
                    <p
                      style={{
                        fontFamily: "Plus Jakarta Sans, sans-serif",
                        fontSize: 11,
                        fontWeight: 700,
                        letterSpacing: "0.1em",
                        color: "var(--ll-primary)",
                        marginBottom: 8,
                      }}
                    >
                      RECOMMENDATIONS
                    </p>
                    <div className="space-y-2">
                      {answer.recommendations.map((rec, i) => (
                        <div key={i} className="flex items-start gap-2.5">
                          <svg
                            className="w-4 h-4 shrink-0 mt-0.5"
                            style={{ color: "var(--ll-primary)" }}
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2.5}
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                          <p
                            style={{
                              fontFamily: "Plus Jakarta Sans, sans-serif",
                              fontSize: 13,
                              color: "var(--ll-on-surface-variant)",
                              lineHeight: 1.6,
                            }}
                          >
                            {rec}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {answer.supportingDates?.length > 0 && (
                  <div>
                    <p
                      style={{
                        fontFamily: "Plus Jakarta Sans, sans-serif",
                        fontSize: 11,
                        fontWeight: 700,
                        letterSpacing: "0.1em",
                        color: "var(--ll-outline)",
                        marginBottom: 8,
                      }}
                    >
                      SUPPORTING DATES
                    </p>
                    <div className="space-y-2">
                      {answer.supportingDates.map((sd, i) => (
                        <div
                          key={i}
                          className="flex items-start gap-3 rounded-xl px-3 py-2"
                          style={{ background: "var(--ll-surface-container)" }}
                        >
                          <span
                            className="rounded-lg px-2 py-0.5 text-xs font-bold shrink-0"
                            style={{
                              background: "var(--ll-primary-container)",
                              color: "var(--ll-on-primary-container)",
                              fontFamily: "Manrope, sans-serif",
                            }}
                          >
                            {sd.date}
                          </span>
                          <p
                            style={{
                              fontFamily: "Plus Jakarta Sans, sans-serif",
                              fontSize: 13,
                              color: "var(--ll-on-surface-variant)",
                              lineHeight: 1.55,
                            }}
                          >
                            {sd.reason}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </SectionCard>
      </section>
    </div>
  );
}
