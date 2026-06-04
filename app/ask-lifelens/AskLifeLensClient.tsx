"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { generate30DaySummary, askLifeLens, sync30DaysOura } from "@/lib/api";
import type { Oura30DaySyncResponse } from "@/lib/api";
import type {
  ThirtyDayReviewResponse,
  ThirtyDaySummaryResponse,
  AskLifeLensResponse,
} from "@/types/review";

// ─── Constants ────────────────────────────────────────────────────────────────

const SUGGESTED_QUESTIONS = [
  "Why was my energy low?",
  "What affected my stress?",
  "Did meditation help?",
  "What should I focus on next week?",
];

// ─── Types ────────────────────────────────────────────────────────────────────

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  data?: AskLifeLensResponse;
  loading?: boolean;
}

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

function uid() {
  return Math.random().toString(36).slice(2);
}

// ─── Spinner ──────────────────────────────────────────────────────────────────

function Spinner({ size = 5 }: { size?: number }) {
  return (
    <svg className={`w-${size} h-${size} animate-spin shrink-0`} style={{ color: "var(--ll-primary)" }} fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
    </svg>
  );
}

// ─── Metric Card ──────────────────────────────────────────────────────────────

function MetricCard({ label, value, color, subtext, showBar, barPct }: {
  label: string; value: string; color: string;
  subtext?: string; showBar?: boolean; barPct?: number;
}) {
  return (
    <div className="flex flex-col rounded-2xl p-4"
      style={{ background: "var(--ll-surface-container-low)", border: "1px solid var(--ll-outline-variant)" }}>
      <span className="font-extrabold leading-none" style={{ fontFamily: "Manrope, sans-serif", fontSize: 28, color }}>
        {value}
      </span>
      <span className="text-xs font-semibold mt-1.5" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-on-surface-variant)", letterSpacing: "0.04em" }}>
        {label}
      </span>
      {subtext && (
        <span className="text-xs mt-0.5" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-outline)" }}>
          {subtext}
        </span>
      )}
      {showBar && barPct != null && (
        <div className="rounded-full overflow-hidden mt-3" style={{ height: 4, background: "var(--ll-surface-container-high)" }}>
          <div className="h-full rounded-full" style={{ width: `${Math.min(barPct, 100)}%`, background: color }} />
        </div>
      )}
    </div>
  );
}

// ─── Pattern list ─────────────────────────────────────────────────────────────

function PatternList({ title, items, color }: { title: string; items: string[]; color: string }) {
  if (!items?.length) return null;
  return (
    <div>
      <p className="text-xs font-bold mb-2" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", letterSpacing: "0.1em", color }}>
        {title}
      </p>
      <div className="space-y-1.5">
        {items.map((item, i) => (
          <div key={i} className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full shrink-0 mt-1.5" style={{ background: color }} />
            <p className="text-sm leading-relaxed" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-on-surface-variant)" }}>
              {item}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Section wrapper ──────────────────────────────────────────────────────────

function SectionCard({ children, accentColor }: { children: React.ReactNode; accentColor?: string }) {
  const gradient = accentColor
    ? `linear-gradient(90deg, ${accentColor}40, ${accentColor}, ${accentColor}40)`
    : "linear-gradient(90deg, rgba(83,99,70,0.3), var(--ll-primary), rgba(102,89,121,0.4))";
  return (
    <div className="rounded-3xl overflow-hidden"
      style={{ background: "var(--ll-surface-container-lowest)", border: "1px solid var(--ll-outline-variant)", boxShadow: "0 2px 4px rgba(0,0,0,0.04), 0 12px 32px rgba(83,99,70,0.08)" }}>
      <div style={{ height: 3, background: gradient }} />
      {children}
    </div>
  );
}

// ─── Chat bubble ──────────────────────────────────────────────────────────────

function UserBubble({ text }: { text: string }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[85%] rounded-3xl rounded-br-lg px-4 py-3"
        style={{ background: "var(--ll-primary)", color: "var(--ll-on-primary)" }}>
        <p className="text-sm leading-relaxed" style={{ fontFamily: "Plus Jakarta Sans, sans-serif" }}>
          {text}
        </p>
      </div>
    </div>
  );
}

function AssistantBubble({ msg }: { msg: ChatMessage }) {
  if (msg.loading) {
    return (
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5"
          style={{ background: "rgba(83,99,70,0.12)" }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path d="M8 9h8M8 13h5M3 20.29V5a2 2 0 012-2h14a2 2 0 012 2v10a2 2 0 01-2 2H7l-4 3.29z"
              stroke="var(--ll-primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        <div className="rounded-3xl rounded-bl-lg px-4 py-3"
          style={{ background: "var(--ll-surface-container-low)", border: "1px solid var(--ll-outline-variant)" }}>
          <div className="flex items-center gap-2">
            <Spinner size={4} />
            <span className="text-sm" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-on-surface-variant)" }}>
              LifeLens is thinking…
            </span>
          </div>
        </div>
      </div>
    );
  }

  const data = msg.data;
  return (
    <div className="flex items-start gap-3">
      {/* Avatar */}
      <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5"
        style={{ background: "rgba(83,99,70,0.12)" }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
          <path d="M8 9h8M8 13h5M3 20.29V5a2 2 0 012-2h14a2 2 0 012 2v10a2 2 0 01-2 2H7l-4 3.29z"
            stroke="var(--ll-primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </div>

      {/* Bubble */}
      <div className="flex-1 min-w-0 space-y-3 rounded-3xl rounded-bl-lg px-4 py-4"
        style={{ background: "var(--ll-surface-container-low)", border: "1px solid var(--ll-outline-variant)" }}>

        {/* Main answer */}
        <p className="text-sm leading-relaxed" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-on-surface)", lineHeight: 1.75 }}>
          {msg.text}
        </p>

        {/* Patterns */}
        {data?.patterns && data.patterns.length > 0 && (
          <div className="pt-2 border-t" style={{ borderColor: "var(--ll-outline-variant)" }}>
            <PatternList title="PATTERNS IDENTIFIED" items={data.patterns} color="var(--ll-secondary)" />
          </div>
        )}

        {/* Recommendations */}
        {data?.recommendations && data.recommendations.length > 0 && (
          <div className="pt-2 border-t" style={{ borderColor: "var(--ll-outline-variant)" }}>
            <p className="text-xs font-bold mb-2" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", letterSpacing: "0.1em", color: "var(--ll-primary)" }}>
              RECOMMENDATIONS
            </p>
            <div className="space-y-1.5">
              {data.recommendations.map((rec, i) => (
                <div key={i} className="flex items-start gap-2.5">
                  <svg className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "var(--ll-primary)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  <p className="text-sm leading-relaxed" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-on-surface-variant)" }}>
                    {rec}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Supporting dates */}
        {data?.supportingDates && data.supportingDates.length > 0 && (
          <div className="pt-2 border-t space-y-1.5" style={{ borderColor: "var(--ll-outline-variant)" }}>
            <p className="text-xs font-bold mb-2" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", letterSpacing: "0.1em", color: "var(--ll-outline)" }}>
              SUPPORTING DATES
            </p>
            {data.supportingDates.map((sd, i) => (
              <div key={i} className="flex items-start gap-2.5 rounded-xl px-3 py-2"
                style={{ background: "var(--ll-surface-container)" }}>
                <span className="rounded-lg px-2 py-0.5 text-xs font-bold shrink-0"
                  style={{ background: "var(--ll-primary-container)", color: "var(--ll-on-primary-container)", fontFamily: "Manrope, sans-serif" }}>
                  {sd.date}
                </span>
                <p className="text-xs leading-snug" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-on-surface-variant)" }}>
                  {sd.reason}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

interface Props {
  initialReview: ThirtyDayReviewResponse | null;
}

export default function AskLifeLensClient({ initialReview }: Props) {
  const router = useRouter();
  const chatEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // 30-Day sync
  const [syncLoading, setSyncLoading]   = useState(false);
  const [syncResult, setSyncResult]     = useState<Oura30DaySyncResponse | null>(null);
  const [syncError, setSyncError]       = useState<string | null>(null);

  // AI summary
  const [summary, setSummary]           = useState<ThirtyDaySummaryResponse | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [summaryExpanded, setSummaryExpanded] = useState(false);

  // Chat
  const [messages, setMessages]         = useState<ChatMessage[]>([]);
  const [input, setInput]               = useState("");
  const [isAsking, setIsAsking]         = useState(false);
  const [askError, setAskError]         = useState<string | null>(null);

  const avgs = initialReview?.averages ?? null;
  const hasChat = messages.length > 0;

  // Scroll to latest chat message
  useEffect(() => {
    if (hasChat) chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, hasChat]);

  // ── 30-Day Sync ───────────────────────────────────────────────────────────

  async function handleSync30Days() {
    setSyncLoading(true); setSyncError(null); setSyncResult(null);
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

  // ── AI Summary ────────────────────────────────────────────────────────────

  async function handleGenerateSummary() {
    setSummaryLoading(true); setSummaryError(null);
    try {
      const result = await generate30DaySummary();
      setSummary(result);
      setSummaryExpanded(true);
    } catch (err) {
      setSummaryError(err instanceof Error ? err.message : "Failed to generate summary");
    } finally {
      setSummaryLoading(false);
    }
  }

  // ── Ask ───────────────────────────────────────────────────────────────────

  async function handleAsk(q?: string) {
    const question = (q ?? input).trim();
    if (!question || isAsking) return;

    setInput("");
    setAskError(null);

    const userMsg: ChatMessage = { id: uid(), role: "user", text: question };
    const loadingMsg: ChatMessage = { id: uid(), role: "assistant", text: "", loading: true };

    setMessages((prev) => [...prev, userMsg, loadingMsg]);
    setIsAsking(true);

    try {
      const result = await askLifeLens(question);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === loadingMsg.id
            ? { ...m, loading: false, text: result.answer ?? "", data: result }
            : m
        )
      );
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== loadingMsg.id));
      setAskError(err instanceof Error ? err.message : "Failed to get answer");
    } finally {
      setIsAsking(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      void handleAsk();
    }
  }

  // Auto-resize textarea
  function handleInputChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    setInput(e.target.value);
    const ta = e.target;
    ta.style.height = "auto";
    ta.style.height = `${Math.min(ta.scrollHeight, 160)}px`;
  }

  return (
    <div className="space-y-5 sm:space-y-6">

      {/* ── Header ── */}
      <section className="fade-up">
        <h1 className="font-extrabold leading-tight"
          style={{ fontFamily: "Manrope, sans-serif", fontSize: "clamp(26px,5vw,36px)", letterSpacing: "-0.02em", color: "var(--ll-on-surface)" }}>
          Ask LifeLens
        </h1>
        <p className="text-base mt-1.5" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-on-surface-variant)" }}>
          Understand your last 30 days
        </p>
        {initialReview && (
          <p className="text-xs mt-1" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-outline)" }}>
            {initialReview.startDate} → {initialReview.endDate}
          </p>
        )}
      </section>

      {/* ─────────────────────────────────────────────────────────────────────
          SECTION 1 — 30-Day Metrics
      ───────────────────────────────────────────────────────────────────── */}
      <section className="fade-up-2">
        <SectionCard>
          <div className="px-4 sm:px-6 pt-5 pb-4 sm:pb-5">

            {/* Section header */}
            <div className="flex items-start justify-between gap-3 flex-wrap mb-4">
              <div className="flex items-center gap-2">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <path d="M3 12h3l3-8 4 16 3-10 2 4h3" stroke="var(--ll-primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <h2 className="text-lg font-extrabold" style={{ fontFamily: "Manrope, sans-serif", color: "var(--ll-on-surface)" }}>
                  30-Day Metrics
                </h2>
              </div>

              <div className="flex flex-col items-end gap-1 shrink-0">
                <button type="button" disabled={syncLoading} onClick={handleSync30Days}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-opacity hover:opacity-80 disabled:opacity-40 min-h-[36px]"
                  style={{
                    background: syncResult ? "rgba(83,99,70,0.12)" : "var(--ll-primary)",
                    color: syncResult ? "var(--ll-primary)" : "var(--ll-on-primary)",
                    fontFamily: "Plus Jakarta Sans, sans-serif",
                  }}>
                  {syncLoading ? <><Spinner size={3} />Syncing…</> : syncResult ? <>✓ Synced</> : (
                    <>
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
                      </svg>
                      Sync 30 Days
                    </>
                  )}
                </button>
                {syncResult && (
                  <span className="text-xs" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-outline)" }}>
                    sleep {syncResult.sleepSaved} · readiness {syncResult.readinessSaved} · activity {syncResult.activitySaved}
                  </span>
                )}
                {syncError && (
                  <span className="text-xs" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-error)" }}>
                    {syncError}
                  </span>
                )}
              </div>
            </div>

            {avgs ? (
              <div className="space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3">
                  <MetricCard label="Avg Sleep Score" value={round1(avgs.sleepScore)} color={scoreColor(avgs.sleepScore)} showBar barPct={avgs.sleepScore ?? 0} subtext={avgs.daysWithSleepData ? `${avgs.daysWithSleepData} days` : undefined} />
                  <MetricCard label="Avg Readiness"   value={round1(avgs.readinessScore)} color={scoreColor(avgs.readinessScore)} showBar barPct={avgs.readinessScore ?? 0} />
                  <MetricCard label="Avg Activity"    value={round1(avgs.activityScore)} color={scoreColor(avgs.activityScore)} showBar barPct={avgs.activityScore ?? 0} subtext={avgs.daysWithActivityData ? `${avgs.daysWithActivityData} days` : undefined} />
                </div>
                <div className="grid grid-cols-2 gap-2 sm:gap-3">
                  <MetricCard label="Avg Stress"   value={minutesToLabel(avgs.stressMinutes)} color="var(--ll-tertiary)" subtext={avgs.daysWithStressData ? `${avgs.daysWithStressData} days` : undefined} />
                  <MetricCard label="Avg Recovery" value={minutesToLabel(avgs.recoveryMinutes)} color="var(--ll-primary)" />
                </div>
              </div>
            ) : (
              <p className="text-sm italic" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-outline)" }}>
                No data yet. Sync your Oura Ring to see 30-day averages.
              </p>
            )}
          </div>
        </SectionCard>
      </section>

      {/* ─────────────────────────────────────────────────────────────────────
          SECTION 2 — Generate Summary
      ───────────────────────────────────────────────────────────────────── */}
      <section className="fade-up-3">
        <SectionCard accentColor="rgba(102,89,121,0.6)">
          <div className="px-4 sm:px-6 pt-5 pb-5">

            {/* Header */}
            <div className="flex items-start justify-between gap-3 flex-wrap mb-3">
              <div className="flex items-center gap-2">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6z"
                    stroke="var(--ll-secondary)" strokeWidth="1.8" strokeLinejoin="round"/>
                </svg>
                <h2 className="text-lg font-extrabold" style={{ fontFamily: "Manrope, sans-serif", color: "var(--ll-on-surface)" }}>
                  Generate Summary
                </h2>
              </div>
              <button type="button" disabled={summaryLoading} onClick={handleGenerateSummary}
                className="touch-target flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-semibold transition-opacity hover:opacity-80 disabled:opacity-40 shrink-0"
                style={{ background: summary ? "rgba(102,89,121,0.12)" : "var(--ll-secondary)", color: summary ? "var(--ll-secondary)" : "#fff", fontFamily: "Plus Jakarta Sans, sans-serif" }}>
                {summaryLoading ? (
                  <><Spinner size={4} />Generating…</>
                ) : summary ? (
                  <>✓ Generated</>
                ) : (
                  <>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                      <path d="M12 3v3M12 18v3M4.22 4.22l2.12 2.12M17.66 17.66l2.12 2.12M3 12h3M18 12h3M4.22 19.78l2.12-2.12M17.66 6.34l2.12-2.12"
                        stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                    </svg>
                    <span className="hidden sm:inline">Generate 30-Day Summary</span>
                    <span className="sm:hidden">Generate</span>
                  </>
                )}
              </button>
            </div>

            {summaryError && (
              <div className="rounded-2xl px-4 py-3 mb-3 text-sm"
                style={{ background: "var(--ll-error-container)", color: "var(--ll-on-error-container)", fontFamily: "Plus Jakarta Sans, sans-serif" }}>
                {summaryError}
              </div>
            )}

            {!summary && !summaryLoading && (
              <p className="text-sm leading-relaxed" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-outline)" }}>
                Generate a personalised AI analysis of your wellbeing trends, patterns, and focus areas over the last 30 days.
              </p>
            )}

            {summaryLoading && (
              <div className="flex items-center gap-3 py-2">
                <Spinner />
                <p className="text-sm" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-on-surface-variant)" }}>
                  Analysing your last 30 days…
                </p>
              </div>
            )}

            {summary && !summaryLoading && (
              <div className="space-y-4">
                {summary.summary && (
                  <p className="text-sm leading-relaxed"
                    style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-on-surface)", borderLeft: "3px solid var(--ll-secondary)", paddingLeft: 12, lineHeight: 1.75 }}>
                    {summary.summary}
                  </p>
                )}

                {/* Collapse toggle */}
                <button type="button" onClick={() => setSummaryExpanded(!summaryExpanded)}
                  className="flex items-center gap-1.5 text-xs font-semibold transition-opacity hover:opacity-70"
                  style={{ color: "var(--ll-secondary)", fontFamily: "Plus Jakarta Sans, sans-serif" }}>
                  <svg className={`w-4 h-4 transition-transform ${summaryExpanded ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7"/>
                  </svg>
                  {summaryExpanded ? "Show less" : "Show patterns & focus areas"}
                </button>

                {summaryExpanded && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <PatternList title="SLEEP PATTERNS"    items={summary.sleepPatterns}    color="var(--ll-primary)"   />
                      <PatternList title="ENERGY PATTERNS"   items={summary.energyPatterns}   color="var(--ll-secondary)" />
                      <PatternList title="STRESS PATTERNS"   items={summary.stressPatterns}   color="var(--ll-tertiary)"  />
                      <PatternList title="RECOVERY PATTERNS" items={summary.recoveryPatterns} color="var(--ll-primary)"   />
                      <PatternList title="ACTIVITY PATTERNS" items={summary.activityPatterns} color="var(--ll-secondary)" />
                    </div>

                    {summary.suggestedFocusAreas?.length > 0 && (
                      <div>
                        <p className="text-xs font-bold mb-2" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", letterSpacing: "0.1em", color: "var(--ll-primary)" }}>
                          SUGGESTED FOCUS AREAS
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {summary.suggestedFocusAreas.map((area, i) => (
                            <span key={i} className="px-3 py-1 rounded-full text-xs font-semibold"
                              style={{ background: "var(--ll-primary-container)", color: "var(--ll-on-primary-container)", fontFamily: "Plus Jakarta Sans, sans-serif" }}>
                              {area}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {summary.generatedAt && (
                  <p className="text-xs" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-outline)" }}>
                    Generated {new Date(summary.generatedAt).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
                  </p>
                )}
              </div>
            )}
          </div>
        </SectionCard>
      </section>

      {/* ─────────────────────────────────────────────────────────────────────
          SECTION 3 — Ask a Question (ChatGPT-style)
      ───────────────────────────────────────────────────────────────────── */}
      <section className="fade-up-4">
        <div className="rounded-3xl overflow-hidden"
          style={{ background: "var(--ll-surface-container-lowest)", border: "1px solid var(--ll-outline-variant)", boxShadow: "0 2px 4px rgba(0,0,0,0.04), 0 12px 32px rgba(83,99,70,0.08)" }}>
          <div style={{ height: 3, background: "linear-gradient(90deg, rgba(83,99,70,0.3), var(--ll-primary), rgba(102,89,121,0.4))" }} />

          {/* Chat section header */}
          <div className="flex items-center gap-2 px-4 sm:px-6 pt-5 pb-3">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path d="M8 9h8M8 13h5M3 20.29V5a2 2 0 012-2h14a2 2 0 012 2v10a2 2 0 01-2 2H7l-4 3.29z"
                stroke="var(--ll-primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <h2 className="text-lg font-extrabold" style={{ fontFamily: "Manrope, sans-serif", color: "var(--ll-on-surface)" }}>
              Ask a Question
            </h2>
            {hasChat && (
              <button type="button" onClick={() => { setMessages([]); setAskError(null); }}
                className="ml-auto text-xs font-semibold transition-opacity hover:opacity-70"
                style={{ color: "var(--ll-outline)", fontFamily: "Plus Jakarta Sans, sans-serif" }}>
                Clear chat
              </button>
            )}
          </div>

          {/* Suggested questions */}
          {!hasChat && (
            <div className="px-4 sm:px-6 pb-4">
              <p className="text-xs font-semibold mb-3" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-outline)", letterSpacing: "0.06em" }}>
                SUGGESTED QUESTIONS
              </p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTED_QUESTIONS.map((q) => (
                  <button key={q} type="button" onClick={() => void handleAsk(q)}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-2xl text-sm font-medium transition-all hover:opacity-80 active:scale-95 text-left"
                    style={{
                      background: "var(--ll-surface-container)",
                      border: "1px solid var(--ll-outline-variant)",
                      color: "var(--ll-on-surface)",
                      fontFamily: "Plus Jakarta Sans, sans-serif",
                    }}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--ll-primary)" strokeWidth={2} className="shrink-0">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 18l6-6-6-6"/>
                    </svg>
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Conversation thread */}
          {hasChat && (
            <div className="px-4 sm:px-6 pb-2 space-y-4">
              {messages.map((msg) =>
                msg.role === "user"
                  ? <UserBubble key={msg.id} text={msg.text} />
                  : <AssistantBubble key={msg.id} msg={msg} />
              )}
              <div ref={chatEndRef} />
            </div>
          )}

          {/* Error */}
          {askError && (
            <div className="mx-4 sm:mx-6 mb-3 rounded-2xl px-4 py-3 text-sm"
              style={{ background: "var(--ll-error-container)", color: "var(--ll-on-error-container)", fontFamily: "Plus Jakarta Sans, sans-serif" }}>
              {askError}
            </div>
          )}

          {/* Input area */}
          <div className="px-4 sm:px-6 pb-5">
            <div className="flex items-end gap-2 rounded-2xl px-4 py-3"
              style={{ background: "var(--ll-surface-container)", border: "1.5px solid var(--ll-outline-variant)" }}
              onFocus={(e) => { (e.currentTarget as HTMLDivElement).style.borderColor = "var(--ll-primary)"; }}
              onBlur={(e) => { (e.currentTarget as HTMLDivElement).style.borderColor = "var(--ll-outline-variant)"; }}>
              <textarea
                ref={textareaRef}
                value={input}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                placeholder={hasChat ? "Ask a follow-up…" : "Ask anything about your last 30 days…"}
                rows={1}
                className="flex-1 resize-none outline-none bg-transparent text-sm leading-relaxed"
                style={{
                  fontFamily: "Plus Jakarta Sans, sans-serif",
                  color: "var(--ll-on-surface)",
                  maxHeight: 160,
                  minHeight: 24,
                }}
              />
              <button
                type="button"
                disabled={isAsking || !input.trim()}
                onClick={() => void handleAsk()}
                className="flex items-center justify-center w-9 h-9 rounded-xl shrink-0 transition-all hover:opacity-80 disabled:opacity-30 active:scale-90"
                style={{ background: "var(--ll-primary)", color: "var(--ll-on-primary)" }}
              >
                {isAsking ? (
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                  </svg>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                )}
              </button>
            </div>
            <p className="text-xs mt-2 text-center hidden sm:block" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-outline)" }}>
              ⌘ Enter to send · Analysing your last 30 days of data
            </p>
          </div>
        </div>
      </section>

    </div>
  );
}
