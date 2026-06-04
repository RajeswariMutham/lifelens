"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useVoiceRecording, RECORDING_ERROR_MESSAGES } from "@/hooks/useVoiceRecording";
import {
  createReflection,
  generateIntelligence,
  getIntelligence,
  getOuraStatus,
  syncOuraLatest,
  getOuraDailyMetrics,
  getMorningCoachToday,
  generateMorningCoach,
} from "@/lib/api";
import type { Reflection } from "@/types/reflection";
import type { DailyIntelligenceRecord } from "@/types/intelligence";
import type { OuraDailyMetrics, OuraStatusResponse } from "@/types/oura";
import type { MorningCoachMessage } from "@/types/morningCoach";
import { localTodayString } from "@/lib/dates";

// ─── Types ────────────────────────────────────────────────────────────────────

type Phase = "idle" | "recording" | "saving" | "analyzing" | "done" | "error";

interface Props {
  initialReflections: Reflection[];
  streak: number;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatElapsed(s: number) {
  const m = Math.floor(s / 60).toString().padStart(2, "0");
  const sec = (s % 60).toString().padStart(2, "0");
  return `${m}:${sec}`;
}

function formatTimeOnly(isoStr: string): string {
  if (!isoStr) return "—";
  const utc = isoStr.endsWith("Z") ? isoStr : isoStr + "Z";
  return new Date(utc).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function formatSleepDuration(seconds: number | null): string {
  if (seconds == null) return "—";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return `${h}h ${m}m`;
}

function formatMinutes(minutes: number | null): string {
  if (minutes == null) return "—";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function timeGreeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

function scoreColor(score: number | null): string {
  if (score == null) return "var(--ll-outline)";
  if (score >= 80) return "var(--ll-primary)";
  if (score >= 60) return "var(--ll-tertiary)";
  return "#e05c5c";
}

// ─── Score bar ────────────────────────────────────────────────────────────────

function ScoreBar({ label, value, color, delay = 0 }: {
  label: string; value: number; color: string; delay?: number;
}) {
  const pct = Math.round((value / 10) * 100);
  return (
    <div>
      <div className="flex justify-between items-center mb-1">
        <span className="text-sm font-medium" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-on-surface-variant)" }}>
          {label}
        </span>
        <span className="text-sm font-bold" style={{ fontFamily: "Manrope, sans-serif", color }}>
          {value}/10
        </span>
      </div>
      <div className="rounded-full overflow-hidden" style={{ height: 6, background: "var(--ll-surface-container-high)" }}>
        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color, transition: `width 1.2s ease ${delay}ms` }} />
      </div>
    </div>
  );
}

// ─── Oura chip inside intelligence card ───────────────────────────────────────

function OuraChip({ label, score }: { label: string; score: number | null }) {
  const color = scoreColor(score);
  return (
    <div
      className="flex flex-col items-center rounded-2xl px-2 sm:px-3 py-2.5 flex-1"
      style={{ background: "var(--ll-surface-container)", border: "1px solid var(--ll-outline-variant)" }}
    >
      <span className="text-xl sm:text-2xl font-extrabold leading-none" style={{ fontFamily: "Manrope, sans-serif", color }}>
        {score ?? "—"}
      </span>
      <span
        className="mt-1 text-center"
        style={{ fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 10, fontWeight: 600, color: "var(--ll-outline)", letterSpacing: "0.06em" }}
      >
        {label.toUpperCase()}
      </span>
    </div>
  );
}

// ─── Today's Intelligence Card ────────────────────────────────────────────────

function IntelligenceCard({ record, generating }: {
  record: DailyIntelligenceRecord | null;
  generating: boolean;
}) {
  return (
    <div
      className="rounded-3xl overflow-hidden"
      style={{
        background: "var(--ll-surface-container-lowest)",
        border: "1px solid var(--ll-outline-variant)",
        boxShadow: "0 2px 4px rgba(0,0,0,0.04), 0 16px 40px rgba(83,99,70,0.12)",
      }}
    >
      <div style={{ height: 3, background: "linear-gradient(90deg, rgba(83,99,70,0.3), var(--ll-primary), rgba(102,89,121,0.4))" }} />

      {/* Header */}
      <div className="flex items-center justify-between px-4 sm:px-6 pt-5 pb-3">
        <div className="flex items-center gap-2.5">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14H9V8h2v8zm4 0h-2V8h2v8z"
              fill="none" stroke="var(--ll-primary)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M12 2a10 10 0 100 20A10 10 0 0012 2z" fill="none" stroke="var(--ll-primary)" strokeWidth="1.8"/>
            <circle cx="12" cy="12" r="3" fill="var(--ll-primary)" opacity="0.3"/>
            <path d="M9 9l1.5 3L12 9l1.5 3L15 9" stroke="var(--ll-primary)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
          </svg>
          <h2 className="text-lg sm:text-xl font-extrabold" style={{ fontFamily: "Manrope, sans-serif", color: "var(--ll-on-surface)" }}>
            Today&apos;s Intelligence
          </h2>
        </div>
        {record && (
          <span className="text-xs" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-outline)" }}>
            {formatTimeOnly(record.updatedAt)}
          </span>
        )}
      </div>

      {generating && (
        <div className="flex items-center gap-3 px-4 sm:px-6 pb-6">
          <svg className="w-5 h-5 animate-spin shrink-0" style={{ color: "var(--ll-primary)" }} fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
          </svg>
          <p className="text-sm" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-on-surface-variant)" }}>
            Generating your intelligence report…
          </p>
        </div>
      )}

      {!generating && !record && (
        <div className="px-4 sm:px-6 pb-6">
          <p className="text-sm leading-relaxed" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-outline)" }}>
            Record your first reflection today to see what&apos;s shaping your day — mood, energy, stress, and how your body is responding.
          </p>
        </div>
      )}

      {!generating && record && (
        <div className="px-4 sm:px-6 pb-5 sm:pb-6 space-y-4 sm:space-y-5">

          {/* Score bars */}
          <div className="space-y-3">
            <ScoreBar label="Mood"   value={record.moodLevel}   color="var(--ll-primary)"   delay={0}   />
            <ScoreBar label="Energy" value={record.energyLevel} color="var(--ll-secondary)" delay={80}  />
            <ScoreBar label="Stress" value={record.stressLevel} color="var(--ll-tertiary)"  delay={160} />
          </div>

          {/* Oura chips — equal columns, no overflow */}
          {(record.sleepScore != null || record.readinessScore != null || record.activityScore != null) && (
            <div className="grid grid-cols-3 gap-2">
              <OuraChip label="Sleep"     score={record.sleepScore} />
              <OuraChip label="Readiness" score={record.readinessScore} />
              <OuraChip label="Activity"  score={record.activityScore} />
            </div>
          )}

          {/* Summary */}
          {record.summary && (
            <p className="text-sm leading-relaxed" style={{
              fontFamily: "Plus Jakarta Sans, sans-serif", lineHeight: 1.75,
              color: "var(--ll-on-surface)", borderLeft: "3px solid var(--ll-primary)", paddingLeft: 12,
            }}>
              {record.summary}
            </p>
          )}

          {/* What this may mean */}
          {record.whatThisMayMean && (
            <div className="rounded-2xl px-4 py-3" style={{ background: "var(--ll-surface-container)" }}>
              <p className="text-xs font-bold mb-1.5" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", letterSpacing: "0.1em", color: "var(--ll-secondary)" }}>
                WHAT THIS MAY MEAN
              </p>
              <p className="text-sm leading-relaxed" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-on-surface-variant)" }}>
                {record.whatThisMayMean}
              </p>
            </div>
          )}

          {/* Personalized suggestions */}
          {record.personalizedSuggestions && record.personalizedSuggestions.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-bold" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", letterSpacing: "0.1em", color: "var(--ll-primary)" }}>
                PERSONALIZED SUGGESTIONS
              </p>
              {record.personalizedSuggestions.map((s, i) => (
                <div key={i} className="flex items-start gap-2.5">
                  <svg className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "var(--ll-primary)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  <p className="text-sm leading-relaxed" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-on-surface-variant)" }}>
                    {s}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Oura connections */}
          {record.ouraConnections && record.ouraConnections.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-bold" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", letterSpacing: "0.1em", color: "var(--ll-outline)" }}>
                OURA CONNECTIONS
              </p>
              {record.ouraConnections.map((c, i) => (
                <div key={i} className="flex items-start gap-2">
                  <svg className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: "var(--ll-outline)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <circle cx="12" cy="12" r="9" />
                    <circle cx="12" cy="12" r="4" />
                  </svg>
                  <p className="text-xs leading-relaxed" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-on-surface-variant)" }}>
                    {c}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Follow-up question */}
          {record.followUpQuestion && (
            <div className="rounded-2xl px-4 py-3" style={{ background: "rgba(102,89,121,0.06)", border: "1px solid rgba(102,89,121,0.15)" }}>
              <p className="text-xs font-bold mb-1.5" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", letterSpacing: "0.1em", color: "var(--ll-secondary)" }}>
                REFLECT ON THIS
              </p>
              <p className="text-sm leading-relaxed italic" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-on-surface)" }}>
                {record.followUpQuestion}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Morning Coach Card ───────────────────────────────────────────────────────

const ENERGY_COLORS: Record<string, string> = {
  High: "var(--ll-primary)",
  Medium: "var(--ll-tertiary)",
  Low: "#e05c5c",
};

function MorningCoachCard() {
  const [msg, setMsg] = useState<MorningCoachMessage | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  useEffect(() => {
    getMorningCoachToday()
      .then(setMsg)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function handleGenerate() {
    setGenerating(true);
    setGenError(null);
    try {
      setMsg(await generateMorningCoach());
    } catch (err) {
      setGenError(err instanceof Error ? err.message : "Could not generate coach message");
    } finally {
      setGenerating(false);
    }
  }

  const energyColor = msg?.energyForecast
    ? (ENERGY_COLORS[msg.energyForecast] ?? "var(--ll-outline)")
    : "var(--ll-outline)";

  return (
    <div
      className="rounded-3xl overflow-hidden"
      style={{
        background: "var(--ll-surface-container-lowest)",
        border: "1px solid var(--ll-outline-variant)",
        boxShadow: "0 2px 4px rgba(0,0,0,0.04), 0 16px 40px rgba(102,94,76,0.10)",
      }}
    >
      <div style={{ height: 3, background: "linear-gradient(90deg, rgba(255,179,71,0.5), rgba(102,94,76,0.7), rgba(83,99,70,0.3))" }} />

      {/* Header */}
      <div className="flex items-center justify-between px-4 sm:px-6 pt-5 pb-3">
        <div className="flex items-center gap-2.5">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="4" stroke="var(--ll-tertiary)" strokeWidth="2" />
            <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"
              stroke="var(--ll-tertiary)" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <h2 className="text-lg sm:text-xl font-extrabold" style={{ fontFamily: "Manrope, sans-serif", color: "var(--ll-on-surface)" }}>
            Morning Coach
          </h2>
        </div>
        <Link
          href="/settings/morning-coach"
          className="flex items-center gap-1 transition-opacity hover:opacity-70 min-h-[44px] px-1"
          style={{ fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 12, color: "var(--ll-outline)", textDecoration: "none" }}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
          </svg>
          Settings
        </Link>
      </div>

      <div className="px-4 sm:px-6 pb-5 sm:pb-6 space-y-4">
        {loading && (
          <div className="flex items-center gap-3">
            <svg className="w-5 h-5 animate-spin shrink-0" style={{ color: "var(--ll-tertiary)" }} fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
            </svg>
            <p className="text-sm" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-on-surface-variant)" }}>
              Loading your morning guidance…
            </p>
          </div>
        )}

        {generating && (
          <div className="flex items-center gap-3">
            <svg className="w-5 h-5 animate-spin shrink-0" style={{ color: "var(--ll-tertiary)" }} fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
            </svg>
            <p className="text-sm" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-on-surface-variant)" }}>
              Crafting your morning guidance…
            </p>
          </div>
        )}

        {!loading && !msg && !generating && (
          <div className="space-y-3">
            <p className="text-sm leading-relaxed" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-outline)" }}>
              No morning coach generated yet today. Get personalized guidance based on last night&apos;s sleep and readiness.
            </p>
            {genError && (
              <p className="text-sm" style={{ color: "var(--ll-error)", fontFamily: "Plus Jakarta Sans, sans-serif" }}>{genError}</p>
            )}
            <button
              type="button"
              onClick={() => { void handleGenerate(); }}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-3 rounded-full font-semibold text-sm transition-opacity hover:opacity-80 min-h-[44px]"
              style={{ background: "var(--ll-tertiary)", color: "#ffffff", fontFamily: "Plus Jakarta Sans, sans-serif" }}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="2" />
                <path d="M12 2v2M12 20v2M2 12h2M20 12h2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
              Generate Morning Coach
            </button>
          </div>
        )}

        {!loading && !generating && msg && (
          <>
            {/* Energy + score chips */}
            <div className="flex items-center gap-2 flex-wrap">
              {msg.energyForecast && (
                <span
                  className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold"
                  style={{
                    background: `color-mix(in srgb, ${energyColor} 12%, transparent)`,
                    color: energyColor,
                    border: `1px solid color-mix(in srgb, ${energyColor} 25%, transparent)`,
                    fontFamily: "Plus Jakarta Sans, sans-serif",
                  }}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-current" />
                  {msg.energyForecast} Energy Day
                </span>
              )}
              {msg.sleepScore != null && (
                <span className="px-2.5 py-1 rounded-full text-xs font-bold"
                  style={{ background: "var(--ll-surface-container)", color: "var(--ll-on-surface-variant)", fontFamily: "Plus Jakarta Sans, sans-serif" }}>
                  Sleep {msg.sleepScore}
                </span>
              )}
              {msg.readinessScore != null && (
                <span className="px-2.5 py-1 rounded-full text-xs font-bold"
                  style={{ background: "var(--ll-surface-container)", color: "var(--ll-on-surface-variant)", fontFamily: "Plus Jakarta Sans, sans-serif" }}>
                  Readiness {msg.readinessScore}
                </span>
              )}
            </div>

            {msg.message && (
              <p className="text-sm leading-relaxed" style={{
                fontFamily: "Plus Jakarta Sans, sans-serif", lineHeight: 1.75,
                color: "var(--ll-on-surface)", borderLeft: "3px solid var(--ll-tertiary)", paddingLeft: 12,
              }}>
                {msg.message}
              </p>
            )}

            {msg.recommendedFocus && (
              <div className="rounded-2xl px-4 py-3" style={{ background: "rgba(102,94,76,0.06)" }}>
                <p className="text-xs font-bold mb-1.5" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", letterSpacing: "0.1em", color: "var(--ll-tertiary)" }}>
                  RECOMMENDED FOCUS
                </p>
                <p className="text-sm leading-relaxed" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-on-surface)" }}>
                  {msg.recommendedFocus}
                </p>
              </div>
            )}

            {msg.suggestedActions && msg.suggestedActions.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", letterSpacing: "0.1em", color: "var(--ll-on-surface-variant)" }}>
                  SUGGESTED ACTIONS
                </p>
                {msg.suggestedActions.map((action, i) => (
                  <div key={i} className="flex items-start gap-2.5">
                    <svg className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "var(--ll-tertiary)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                    <p className="text-sm leading-relaxed" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-on-surface-variant)" }}>
                      {action}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Smart Wake placeholder */}
            <div style={{ borderTop: "1px solid var(--ll-outline-variant)", paddingTop: 14 }}>
              <div className="flex items-center gap-2 mb-2">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--ll-outline)" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 22C6.477 22 2 17.523 2 12S6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6l4 2" />
                </svg>
                <p className="text-xs font-bold" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", letterSpacing: "0.1em", color: "var(--ll-outline)" }}>
                  SMART WAKE · COMING SOON
                </p>
              </div>
              <p className="text-xs leading-relaxed italic" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-outline)" }}>
                Your best wake-up window based on 30 days of sleep patterns will appear here.
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Oura score card ──────────────────────────────────────────────────────────

function OuraScoreCard({ label, score }: { label: string; score: number | null }) {
  const color = scoreColor(score);
  return (
    <div
      className="flex flex-col items-center justify-center rounded-2xl py-4 px-2"
      style={{ background: "var(--ll-surface-container-low)", border: "1px solid var(--ll-outline-variant)" }}
    >
      <span className="font-extrabold leading-none" style={{ fontFamily: "Manrope, sans-serif", fontSize: "clamp(24px,6vw,32px)", color }}>
        {score != null ? score : "—"}
      </span>
      <span className="mt-1 text-center text-xs font-semibold" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-on-surface-variant)" }}>
        {label}
      </span>
    </div>
  );
}

function MetricTile({ label, value, unit = "" }: { label: string; value: string | number | null; unit?: string }) {
  if (value == null) return null;
  return (
    <div className="rounded-2xl p-3" style={{ background: "var(--ll-surface-container-low)" }}>
      <p className="text-xs font-bold" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-outline)", letterSpacing: "0.06em" }}>{label}</p>
      <p className="text-lg font-bold mt-0.5" style={{ fontFamily: "Manrope, sans-serif", color: "var(--ll-on-surface)" }}>{value}{unit}</p>
    </div>
  );
}

// ─── Oura Health Metrics Section ──────────────────────────────────────────────

function OuraSection({ today }: { today: string }) {
  const [status, setStatus]       = useState<OuraStatusResponse | null>(null);
  const [metrics, setMetrics]     = useState<OuraDailyMetrics | null>(null);
  const [syncing, setSyncing]     = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncSuccess, setSyncSuccess] = useState(false);

  useEffect(() => {
    void loadStatus();
    const params = new URLSearchParams(window.location.search);
    if (params.get("oura") === "connected") {
      window.history.replaceState({}, document.title, window.location.pathname);
      void loadStatus();
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function loadStatus() {
    try {
      const s = await getOuraStatus();
      setStatus(s);
      if (s.connected) {
        try { setMetrics(await getOuraDailyMetrics(today)); } catch { /* no data yet */ }
      }
    } catch {
      setStatus({ connected: false, connectedAt: null, lastSyncedAt: null });
    }
  }

  async function handleSync() {
    setSyncing(true); setSyncError(null); setSyncSuccess(false);
    try {
      const result = await syncOuraLatest();
      if (result.metrics) setMetrics(result.metrics);
      else setMetrics(await getOuraDailyMetrics(today).catch(() => null) as OuraDailyMetrics | null);
      setSyncSuccess(true);
      setTimeout(() => setSyncSuccess(false), 3000);
      const s = await getOuraStatus();
      setStatus(s);
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : "Sync failed");
    } finally {
      setSyncing(false);
    }
  }

  const hasMetrics = metrics && (metrics.sleepScore != null || metrics.readinessScore != null || metrics.activityScore != null);

  return (
    <div
      className="rounded-3xl overflow-hidden"
      style={{ background: "var(--ll-surface-container-lowest)", border: "1px solid var(--ll-outline-variant)", boxShadow: "0 2px 4px rgba(0,0,0,0.04), 0 12px 32px rgba(83,99,70,0.08)" }}
    >
      {/* Header — wraps on very small screens */}
      <div className="flex items-center justify-between gap-3 flex-wrap px-4 sm:px-6 pt-5 sm:pt-6 pb-4">
        <div className="flex items-center gap-2">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="9" stroke="var(--ll-primary)" strokeWidth="2.5" />
            <circle cx="12" cy="12" r="5" stroke="var(--ll-primary)" strokeWidth="1.5" strokeDasharray="2 2" />
          </svg>
          <h2 className="text-lg sm:text-xl font-extrabold" style={{ fontFamily: "Manrope, sans-serif", color: "var(--ll-on-surface)" }}>
            Health Metrics
          </h2>
        </div>

        {status?.connected && (
          <div className="flex items-center gap-2 shrink-0">
            <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold"
              style={{ background: "rgba(83,99,70,0.12)", color: "var(--ll-primary)" }}>
              <span className="w-1.5 h-1.5 rounded-full bg-current" />Connected
            </span>
            <div className="flex flex-col items-end gap-0.5">
              <button
                type="button"
                disabled={syncing}
                onClick={handleSync}
                className="min-h-[36px] px-3 py-1.5 rounded-full text-xs font-semibold transition-opacity hover:opacity-80 disabled:opacity-40"
                style={{ background: syncSuccess ? "rgba(83,99,70,0.15)" : "var(--ll-primary)", color: syncSuccess ? "var(--ll-primary)" : "var(--ll-on-primary)", fontFamily: "Plus Jakarta Sans, sans-serif" }}
              >
                {syncing ? "Syncing…" : syncSuccess ? "✓ Synced" : "Sync Now"}
              </button>
              {(status.lastSyncedAt || metrics?.lastSyncedAt) && (
                <span className="text-xs" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-outline)" }}>
                  {formatTimeOnly(status.lastSyncedAt ?? metrics?.lastSyncedAt ?? "")}
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="px-4 sm:px-6 pb-5 sm:pb-6">
        {status == null && (
          <div className="flex justify-center py-6">
            <svg className="w-6 h-6 animate-spin" style={{ color: "var(--ll-primary)" }} fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
            </svg>
          </div>
        )}

        {status && !status.connected && (
          <div className="flex flex-col items-center gap-4 py-4 text-center">
            <p className="text-sm leading-relaxed" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-on-surface-variant)" }}>
              Connect your Oura Ring to enrich your daily intelligence with sleep, readiness, activity, and stress data.
            </p>
            <button
              type="button"
              onClick={() => { window.location.href = "/api/oura/connect"; }}
              className="flex items-center gap-2 px-5 py-3 rounded-full font-semibold text-sm transition-opacity hover:opacity-80 min-h-[44px]"
              style={{ background: "var(--ll-primary)", color: "var(--ll-on-primary)", fontFamily: "Plus Jakarta Sans, sans-serif" }}
            >
              Connect Oura Ring
            </button>
          </div>
        )}

        {status?.connected && (
          <>
            {syncError && (
              <div className="mb-4 rounded-2xl px-4 py-3 text-sm"
                style={{ background: "var(--ll-error-container)", color: "var(--ll-on-error-container)" }}>
                {syncError}
              </div>
            )}

            {hasMetrics ? (
              <div className="space-y-4">
                {/* 3 score cards — equal grid columns, no overflow */}
                <div className="grid grid-cols-3 gap-2 sm:gap-3">
                  <OuraScoreCard label="Sleep"     score={metrics.sleepScore} />
                  <OuraScoreCard label="Readiness" score={metrics.readinessScore} />
                  <OuraScoreCard label="Activity"  score={metrics.activityScore} />
                </div>

                {/* Metric tiles — 2 columns always */}
                <div className="grid grid-cols-2 gap-2 sm:gap-3">
                  <MetricTile label="TOTAL SLEEP"   value={formatSleepDuration(metrics.totalSleepSeconds)} />
                  <MetricTile label="AVG HRV"        value={metrics.averageHrv}        unit=" ms" />
                  <MetricTile label="RESTING HR"     value={metrics.lowestHeartRate}   unit=" bpm" />
                  <MetricTile label="STEPS"          value={metrics.steps?.toLocaleString() ?? null} />
                  <MetricTile label="INACTIVE TIME"  value={metrics.inactiveTimeMinutes != null ? formatMinutes(metrics.inactiveTimeMinutes) : null} />
                  <MetricTile label="ACTIVE CAL"     value={metrics.activeCalories}    unit=" kcal" />
                  <MetricTile label="STRESS TIME"    value={metrics.highStressMinutes != null ? `${metrics.highStressMinutes} min` : null} />
                  <MetricTile label="RECOVERY TIME"  value={metrics.recoveryMinutes   != null ? `${metrics.recoveryMinutes} min`   : null} />
                </div>

                {metrics.stressDaySummary && (
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-outline)" }}>
                      Today&apos;s stress summary:
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-xs font-bold capitalize"
                      style={{ background: "var(--ll-primary-container)", color: "var(--ll-on-primary-container)" }}>
                      {metrics.stressDaySummary}
                    </span>
                  </div>
                )}
              </div>
            ) : !syncing ? (
              <div className="flex items-center gap-3 py-2">
                <p className="text-sm italic" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-outline)" }}>
                  No Oura data for today yet.
                </p>
                <button
                  type="button"
                  onClick={handleSync}
                  className="text-sm font-semibold underline-offset-2 hover:underline"
                  style={{ color: "var(--ll-primary)", fontFamily: "Plus Jakarta Sans, sans-serif" }}
                >
                  Sync Now
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3 py-2">
                <svg className="w-5 h-5 animate-spin shrink-0" style={{ color: "var(--ll-primary)" }} fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                </svg>
                <span className="text-sm" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-on-surface-variant)" }}>Fetching your Oura data…</span>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// ─── Today's Reflection Card ──────────────────────────────────────────────────

function TodaysReflectionCard({ latestReflection, date }: { latestReflection: Reflection | null; date: string }) {
  return (
    <div
      className="rounded-3xl overflow-hidden"
      style={{ background: "var(--ll-surface-container-lowest)", border: "1px solid var(--ll-outline-variant)", boxShadow: "0 2px 4px rgba(0,0,0,0.04), 0 12px 32px rgba(83,99,70,0.10)" }}
    >
      <div className="flex items-start justify-between px-4 sm:px-6 pt-5 sm:pt-6 pb-4">
        <h2 className="font-extrabold leading-tight" style={{ fontFamily: "Manrope, sans-serif", fontSize: "clamp(20px,5vw,24px)", color: "var(--ll-on-surface)" }}>
          Today&apos;s<br />Reflection
        </h2>
        {latestReflection && (
          <span className="text-xs font-bold mt-1" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", letterSpacing: "0.12em", color: "var(--ll-outline)" }}>
            TRANSCRIBED
          </span>
        )}
      </div>

      <div className="px-4 sm:px-6 pb-5">
        {latestReflection?.journalText ? (
          <blockquote
            className="pl-3 sm:pl-4 italic text-sm sm:text-base leading-relaxed"
            style={{ borderLeft: "3px solid var(--ll-primary)", fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-on-surface)" }}
          >
            &ldquo;{latestReflection.journalText}&rdquo;
          </blockquote>
        ) : (
          <p className="text-sm italic" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-outline)" }}>
            Tap Start Pulse to record your first reflection today.
          </p>
        )}
      </div>

      {latestReflection && (
        <div className="px-4 sm:px-6 pb-5 flex justify-end">
          <Link
            href={`/reflections/${date}`}
            className="flex items-center gap-1 hover:gap-2 transition-all duration-200 min-h-[44px]"
            style={{ fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 14, fontWeight: 500, color: "var(--ll-on-surface-variant)", textDecoration: "none" }}
          >
            View Full Reflection
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 18l6-6-6-6" />
            </svg>
          </Link>
        </div>
      )}
    </div>
  );
}

// ─── Timeline entry ───────────────────────────────────────────────────────────

function TimelineEntry({ reflection }: { reflection: Reflection }) {
  return (
    <div
      className="rounded-2xl p-4"
      style={{ background: "var(--ll-surface-container-lowest)", border: "1px solid var(--ll-outline-variant)" }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold mb-1" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-outline)", letterSpacing: "0.04em" }}>
            {formatTimeOnly(reflection.createdAt)}
          </p>
          <p className="line-clamp-2 text-sm leading-snug" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-on-surface)" }}>
            {reflection.journalText ?? <em style={{ color: "var(--ll-outline)" }}>No text</em>}
          </p>
        </div>
        <div className="flex gap-1.5 shrink-0 flex-wrap justify-end">
          {reflection.moodLevel != null && (
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full"
              style={{ background: "rgba(83,99,70,0.12)", color: "var(--ll-primary)" }}>
              M:{reflection.moodLevel}
            </span>
          )}
          {reflection.energyLevel != null && (
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full"
              style={{ background: "rgba(102,89,121,0.12)", color: "var(--ll-secondary)" }}>
              E:{reflection.energyLevel}
            </span>
          )}
          {reflection.stressLevel != null && (
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full"
              style={{ background: "rgba(102,94,76,0.12)", color: "var(--ll-tertiary)" }}>
              S:{reflection.stressLevel}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function DashboardClient({ initialReflections, streak }: Props) {
  const today = useMemo(() => localTodayString(), []);

  const [reflections, setReflections]           = useState<Reflection[]>(initialReflections);
  const [intelligence, setIntelligence]         = useState<DailyIntelligenceRecord | null>(null);
  const [intelligenceGenerating, setIntelligenceGenerating] = useState(false);
  const [phase, setPhase]                       = useState<Phase>("idle");
  const [phaseError, setPhaseError]             = useState<string | null>(null);
  const [elapsed, setElapsed]                   = useState(0);
  const [liveTranscript, setLiveTranscript]     = useState("");

  const transcriptRef    = useRef("");
  const pendingStopRef   = useRef(false);
  const prevRecordingRef = useRef(false);
  const timerRef         = useRef<ReturnType<typeof setInterval> | null>(null);

  const { isSupported, isRecording, interimText, error: recError, start, stop, clearError } =
    useVoiceRecording(
      useCallback((seg: string) => {
        transcriptRef.current = transcriptRef.current ? `${transcriptRef.current} ${seg}` : seg;
        setLiveTranscript(transcriptRef.current);
      }, [])
    );

  useEffect(() => {
    getIntelligence(today)
      .then((record) => { if (record) setIntelligence(record); })
      .catch(() => {});
  }, [today]);

  useEffect(() => {
    if (isRecording) {
      setElapsed(0);
      timerRef.current = setInterval(() => setElapsed((s) => s + 1), 1000);
    } else {
      if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [isRecording]);

  useEffect(() => {
    const was = prevRecordingRef.current;
    prevRecordingRef.current = isRecording;
    if (was && !isRecording && pendingStopRef.current) {
      pendingStopRef.current = false;
      void saveAndAnalyze();
    }
  }, [isRecording]); // eslint-disable-line react-hooks/exhaustive-deps

  async function saveAndAnalyze() {
    const transcript = transcriptRef.current.trim();
    transcriptRef.current = "";
    setLiveTranscript("");
    if (!transcript) { setPhase("idle"); return; }

    try {
      setPhase("saving");
      const created = await createReflection({
        reflectionDate: today, journalText: transcript,
        moodLevel: null, energyLevel: null, stressLevel: null,
      });
      setReflections((prev) => [created, ...prev]);

      setPhase("analyzing");
      setIntelligenceGenerating(true);
      try {
        const record = await generateIntelligence(today);
        setIntelligence(record);
      } catch { /* intelligence optional */ }
      finally { setIntelligenceGenerating(false); }

      setPhase("done");
      setTimeout(() => setPhase("idle"), 2500);
    } catch (err) {
      setPhaseError(err instanceof Error ? err.message : "Something went wrong");
      setPhase("error");
    }
  }

  function handleStart() {
    transcriptRef.current = "";
    setLiveTranscript("");
    pendingStopRef.current = false;
    setPhaseError(null);
    clearError();
    start();
    setPhase("recording");
  }

  function handleStop() {
    pendingStopRef.current = true;
    stop();
  }

  const todayReflections = useMemo(
    () => reflections.filter((r) => r.reflectionDate === today),
    [reflections, today]
  );
  const latestReflection = todayReflections[0] ?? null;
  const olderReflections = todayReflections.slice(1);

  return (
    <div className="flex-1 w-full max-w-2xl mx-auto px-4 sm:px-5 py-6 sm:py-8 space-y-5 sm:space-y-6"
      style={{ background: "var(--ll-background)" }}>

      {/* Greeting */}
      <section className="fade-up">
        <h1
          className="font-extrabold leading-tight"
          style={{ fontFamily: "Manrope, sans-serif", fontSize: "clamp(26px, 6vw, 36px)", letterSpacing: "-0.02em", color: "var(--ll-on-surface)" }}
        >
          {timeGreeting()}, Raji
        </h1>
        <p className="text-base mt-1.5" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-on-surface-variant)" }}>
          Your personal intelligence is ready.
        </p>
        {streak > 0 && (
          <div className="inline-flex items-center gap-2 mt-3 px-3 py-1.5 rounded-full text-xs font-bold"
            style={{ background: "rgba(83,99,70,0.1)", color: "var(--ll-primary)" }}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            {streak}d streak
          </div>
        )}
      </section>

      {/* Morning Coach */}
      <section className="fade-up-2"><MorningCoachCard /></section>

      {/* Today's Intelligence */}
      <section className="fade-up-3">
        <IntelligenceCard record={intelligence} generating={intelligenceGenerating} />
      </section>

      {/* Voice Recorder */}
      <section className="fade-up-4">
        <div
          className="rounded-3xl overflow-hidden"
          style={{ background: "var(--ll-surface-container-lowest)", border: "1px solid var(--ll-outline-variant)", boxShadow: "0 2px 4px rgba(0,0,0,0.04), 0 12px 32px rgba(83,99,70,0.08)" }}
        >
          {/* Idle / Done */}
          {(phase === "idle" || phase === "done") && (
            <div className="flex flex-col items-center py-10 px-4 sm:px-6 text-center">
              <div className="relative mb-8">
                {/* Start Pulse button — always centered */}
                <button
                  type="button"
                  disabled={!isSupported}
                  onClick={handleStart}
                  aria-label="Start voice recording"
                  className="pulse-glow atmospheric-shadow w-32 h-32 rounded-full flex items-center justify-center cursor-pointer transition-transform active:scale-90 duration-200 disabled:opacity-40"
                  style={{ background: "var(--ll-primary)" }}
                >
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="white" stroke="white" strokeWidth={0.4}>
                    <path d="M12 1a4 4 0 00-4 4v7a4 4 0 008 0V5a4 4 0 00-4-4z" />
                    <path fill="none" strokeWidth={2} strokeLinecap="round" d="M19 10v2a7 7 0 01-14 0v-2M12 19v4M8 23h8" />
                  </svg>
                </button>
                <div
                  className="absolute -bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap px-4 py-1 rounded-full text-xs font-bold"
                  style={{
                    background: phase === "done" ? "rgba(83,99,70,0.15)" : "var(--ll-primary-container)",
                    color: phase === "done" ? "var(--ll-primary)" : "var(--ll-on-primary-container)",
                    fontFamily: "Plus Jakarta Sans, sans-serif",
                    letterSpacing: "0.12em",
                  }}
                >
                  {phase === "done" ? "✓ SAVED" : "START PULSE"}
                </div>
              </div>
              <div className="mt-4 w-full max-w-xs">
                <h3 className="text-xl font-bold" style={{ fontFamily: "Manrope, sans-serif", color: "var(--ll-on-surface)" }}>Speak your mind</h3>
                <p className="text-sm mt-2 leading-relaxed" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-on-surface-variant)" }}>
                  {isSupported
                    ? "Tap and talk. AI listens, understands, and updates your intelligence."
                    : "Voice input isn't supported here. Use the Reflect page to type."}
                </p>
              </div>
            </div>
          )}

          {/* Recording */}
          {phase === "recording" && (
            <div className="relative flex flex-col items-center py-10 px-4 sm:px-6 overflow-hidden">
              <div className="absolute inset-0 pointer-events-none overflow-hidden">
                <div style={{
                  position: "absolute", width: 240, height: 240, top: "50%", left: "50%",
                  background: "linear-gradient(135deg,rgba(83,99,70,0.2),rgba(102,89,121,0.14))",
                  filter: "blur(48px)", borderRadius: "43% 57% 41% 59%/57% 45% 55% 43%",
                  animation: "morph 6s infinite alternate ease-in-out",
                  transform: "translate(-50%,-50%)",
                }} />
              </div>
              <div className="relative z-10 flex items-center gap-3 mb-6">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500" style={{ animation: "blink-dot 1.2s ease-in-out infinite" }} />
                <span className="font-extrabold" style={{ fontFamily: "Manrope, sans-serif", fontSize: 26, color: "var(--ll-on-surface)", letterSpacing: "-0.02em" }}>
                  {formatElapsed(elapsed)}
                </span>
              </div>
              <button
                type="button"
                onClick={handleStop}
                className="relative z-10 w-24 h-24 rounded-full flex items-center justify-center atmospheric-shadow cursor-pointer transition-transform active:scale-90"
                style={{ background: "#ef4444" }}
              >
                <svg width="32" height="32" viewBox="0 0 24 24" fill="white"><rect x="6" y="6" width="12" height="12" rx="2" /></svg>
              </button>
              <p className="relative z-10 mt-3 text-sm" style={{ color: "var(--ll-outline)", fontFamily: "Plus Jakarta Sans, sans-serif" }}>
                Tap to stop recording
              </p>
              {(liveTranscript || interimText) && (
                <div
                  className="relative z-10 mt-4 w-full max-w-sm rounded-2xl px-4 py-3 text-sm italic text-center"
                  style={{ background: "var(--ll-surface-container)", color: "var(--ll-on-surface-variant)", border: "1px solid var(--ll-outline-variant)" }}
                >
                  {liveTranscript || interimText}
                </div>
              )}
            </div>
          )}

          {/* Saving / Analysing */}
          {(phase === "saving" || phase === "analyzing") && (
            <div className="flex flex-col items-center gap-4 py-12 px-4 sm:px-6 text-center">
              <svg className="w-9 h-9 animate-spin" style={{ color: "var(--ll-primary)" }} fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
              <p className="text-lg font-bold" style={{ fontFamily: "Manrope, sans-serif", color: "var(--ll-on-surface)" }}>
                {phase === "saving" ? "Saving your reflection…" : "Generating your intelligence…"}
              </p>
              {phase === "analyzing" && (
                <p className="text-sm" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-on-surface-variant)" }}>
                  LifeLens AI is analysing your full day.
                </p>
              )}
            </div>
          )}

          {/* Error */}
          {phase === "error" && (
            <div className="flex flex-col items-center gap-4 py-10 px-4 sm:px-6 text-center">
              <p className="text-sm" style={{ color: "var(--ll-on-error-container)", fontFamily: "Plus Jakarta Sans, sans-serif" }}>
                {phaseError || "Something went wrong."}
              </p>
              <button
                onClick={() => { setPhase("idle"); setPhaseError(null); }}
                className="px-5 py-2.5 rounded-full text-sm font-semibold min-h-[44px]"
                style={{ background: "var(--ll-primary)", color: "var(--ll-on-primary)", fontFamily: "Plus Jakarta Sans, sans-serif" }}
              >
                Try again
              </button>
            </div>
          )}

          {recError && phase === "idle" && (
            <div className="px-4 sm:px-5 pb-5">
              <div className="rounded-2xl px-4 py-3 text-sm"
                style={{ background: "var(--ll-error-container)", color: "var(--ll-on-error-container)" }}>
                {RECORDING_ERROR_MESSAGES[recError]}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Today's Reflection */}
      <section className="fade-up-4">
        <TodaysReflectionCard latestReflection={latestReflection} date={today} />
      </section>

      {/* Oura Metrics */}
      <section className="fade-up-4">
        <OuraSection today={today} />
      </section>

      {/* Earlier today */}
      {olderReflections.length > 0 && (
        <section className="fade-up-4">
          <div className="flex items-center gap-3 mb-3">
            <h3 className="text-base font-bold" style={{ fontFamily: "Manrope, sans-serif", color: "var(--ll-on-surface)" }}>
              Earlier today
            </h3>
            <span className="px-2 py-0.5 rounded-full text-xs font-bold"
              style={{ background: "var(--ll-primary-container)", color: "var(--ll-on-primary-container)" }}>
              {olderReflections.length}
            </span>
          </div>
          <div className="space-y-2">
            {olderReflections.map((r) => <TimelineEntry key={r.id} reflection={r} />)}
          </div>
        </section>
      )}

      {todayReflections.length === 0 && phase === "idle" && (
        <section className="fade-up-4 text-center py-4">
          <p className="text-sm" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-outline)" }}>
            No reflections yet today. Tap{" "}
            <strong style={{ color: "var(--ll-primary)" }}>Start Pulse</strong> to begin.
          </p>
        </section>
      )}
    </div>
  );
}
