"use client";

import { useEffect, useState } from "react";
import { getDailyIntelligence } from "@/lib/api";
import type { DailyIntelligenceResponse, Reflection } from "@/types/reflection";

const INTEL_KEY = (d: string) => `ll_intel_${d}`;

interface Props {
  date: string;
  reflections: Reflection[];
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatTimeOnly(isoStr: string): string {
  if (!isoStr) return "—";
  const utc = isoStr.endsWith("Z") ? isoStr : isoStr + "Z";
  return new Date(utc).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function formatDateFull(dateStr: string): string {
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString(undefined, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

// ─── Score Bar ────────────────────────────────────────────────────────────────

function ScoreBar({
  label, value, color, delay = 0,
}: { label: string; value: number; color: string; delay?: number }) {
  const pct = Math.round((value / 10) * 100);
  return (
    <div>
      <div className="flex justify-between items-center mb-1.5">
        <span style={{
          fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 14,
          color: "var(--ll-on-surface-variant)", fontWeight: 500,
        }}>
          {label}
        </span>
        <span style={{
          fontFamily: "Manrope, sans-serif", fontSize: 16, fontWeight: 700, color,
        }}>
          {value}/10
        </span>
      </div>
      <div className="rounded-full overflow-hidden" style={{ height: 8, background: "var(--ll-surface-container-high)" }}>
        <div
          className="h-full rounded-full"
          style={{
            width: `${pct}%`, background: color,
            transition: `width 1.3s ease ${delay}ms`,
          }}
        />
      </div>
    </div>
  );
}

// ─── Insights List ────────────────────────────────────────────────────────────

function InsightsList({
  title,
  insights,
  iconColor,
}: {
  title: string;
  insights: string[];
  iconColor: string;
}) {
  if (!insights || insights.length === 0) return null;
  return (
    <section>
      <h2 style={{
        fontFamily: "Manrope, sans-serif", fontSize: 17, fontWeight: 700,
        color: "var(--ll-on-surface)", letterSpacing: "0.01em", marginBottom: 16,
      }}>
        {title}
      </h2>
      <div className="space-y-3">
        {insights.map((insight, i) => (
          <div key={i}
            className="flex items-start gap-3 rounded-2xl p-4"
            style={{
              background: "var(--ll-surface-container-lowest)",
              border: "1px solid var(--ll-outline-variant)",
            }}>
            <div className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5"
              style={{ background: `${iconColor}1a` }}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none"
                stroke={iconColor} strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <p style={{
              fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 14,
              lineHeight: 1.6, color: "var(--ll-on-surface)",
            }}>
              {insight}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function ReflectionDateClient({ date, reflections }: Props) {
  const [intelligence, setIntelligence] = useState<DailyIntelligenceResponse | null>(null);
  const [loadingIntel, setLoadingIntel] = useState(false);
  const [intelError, setIntelError] = useState<string | null>(null);

  // Try loading from localStorage cache first
  useEffect(() => {
    try {
      const cached = localStorage.getItem(INTEL_KEY(date));
      if (cached) setIntelligence(JSON.parse(cached));
    } catch { /* ignore */ }
  }, [date]);

  async function fetchIntelligence() {
    setLoadingIntel(true);
    setIntelError(null);
    try {
      const result = await getDailyIntelligence(date);
      if (result) {
        setIntelligence(result);
        localStorage.setItem(INTEL_KEY(date), JSON.stringify(result));
      } else {
        setIntelError("No reflections found for this date.");
      }
    } catch (err) {
      setIntelError(err instanceof Error ? err.message : "AI analysis failed.");
    } finally {
      setLoadingIntel(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* ── Date header ── */}
      <div>
        <p style={{
          fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 12,
          fontWeight: 700, letterSpacing: "0.1em", color: "var(--ll-outline)",
          marginBottom: 4,
        }}>
          DATE
        </p>
        <h1 style={{
          fontFamily: "Manrope, sans-serif", fontWeight: 800,
          fontSize: "clamp(22px,5vw,32px)", lineHeight: 1.2,
          letterSpacing: "-0.02em", color: "var(--ll-on-surface)",
        }}>
          {formatDateFull(date)}
        </h1>
      </div>

      {/* ── Journal Timeline ── */}
      <section>
        <div className="flex items-center gap-3 mb-4">
          <h2 style={{
            fontFamily: "Manrope, sans-serif", fontSize: 17, fontWeight: 700,
            color: "var(--ll-on-surface)", letterSpacing: "0.01em",
          }}>
            TODAY&apos;S JOURNAL TIMELINE
          </h2>
          <span className="px-2 py-0.5 rounded-full text-xs font-bold"
            style={{ background: "var(--ll-primary-container)", color: "var(--ll-on-primary-container)" }}>
            {reflections.length}
          </span>
        </div>

        {reflections.length === 0 ? (
          <p style={{ fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 14, color: "var(--ll-outline)" }}>
            No reflections found for this date.
          </p>
        ) : (
          <div className="space-y-3">
            {reflections.map((r) => (
              <div key={r.id}
                className="rounded-2xl p-5"
                style={{
                  background: "var(--ll-surface-container-lowest)",
                  border: "1px solid var(--ll-outline-variant)",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                }}>
                {/* Time */}
                <p style={{
                  fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 12,
                  fontWeight: 700, color: "var(--ll-primary)", letterSpacing: "0.06em",
                  marginBottom: 8,
                }}>
                  {formatTimeOnly(r.createdAt)}
                </p>
                {/* Text */}
                <p style={{
                  fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 15,
                  lineHeight: 1.7, color: "var(--ll-on-surface)",
                }}>
                  {r.journalText || <em style={{ color: "var(--ll-outline)" }}>No text recorded</em>}
                </p>
                {/* User scores */}
                {(r.moodLevel != null || r.energyLevel != null || r.stressLevel != null) && (
                  <div className="flex gap-2 mt-3 flex-wrap">
                    {r.moodLevel != null && (
                      <span style={{ fontSize: 12, fontWeight: 600, padding: "3px 10px", borderRadius: 9999, background: "rgba(83,99,70,0.12)", color: "var(--ll-primary)" }}>
                        Mood {r.moodLevel}
                      </span>
                    )}
                    {r.energyLevel != null && (
                      <span style={{ fontSize: 12, fontWeight: 600, padding: "3px 10px", borderRadius: 9999, background: "rgba(102,89,121,0.12)", color: "var(--ll-secondary)" }}>
                        Energy {r.energyLevel}
                      </span>
                    )}
                    {r.stressLevel != null && (
                      <span style={{ fontSize: 12, fontWeight: 600, padding: "3px 10px", borderRadius: 9999, background: "rgba(102,94,76,0.12)", color: "var(--ll-tertiary)" }}>
                        Stress {r.stressLevel}
                      </span>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ── Daily AI Summary ── */}
      <section>
        <h2 style={{
          fontFamily: "Manrope, sans-serif", fontSize: 17, fontWeight: 700,
          color: "var(--ll-on-surface)", letterSpacing: "0.01em", marginBottom: 16,
        }}>
          DAILY AI SUMMARY
        </h2>

        {/* Loading */}
        {loadingIntel && (
          <div className="flex items-center gap-3 rounded-2xl px-5 py-4"
            style={{ background: "var(--ll-surface-container)", border: "1px solid var(--ll-outline-variant)" }}>
            <svg className="w-5 h-5 animate-spin shrink-0" style={{ color: "var(--ll-primary)" }}
              fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
            </svg>
            <span style={{ fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 14, color: "var(--ll-on-surface-variant)" }}>
              LifeLens AI is analysing all your reflections for this day…
            </span>
          </div>
        )}

        {/* Error */}
        {intelError && !loadingIntel && (
          <div className="rounded-2xl px-5 py-4 mb-4"
            style={{ background: "var(--ll-error-container)", color: "var(--ll-on-error-container)" }}>
            <p style={{ fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 14 }}>{intelError}</p>
          </div>
        )}

        {/* Intelligence card */}
        {intelligence && !loadingIntel && (
          <div className="rounded-2xl overflow-hidden"
            style={{
              background: "var(--ll-surface-container-lowest)",
              border: "1px solid var(--ll-outline-variant)",
              boxShadow: "0 2px 4px rgba(0,0,0,0.04), 0 12px 32px rgba(83,99,70,0.10)",
            }}>
            {/* Green top bar */}
            <div style={{ height: 4, background: `linear-gradient(90deg, rgba(83,99,70,0.3), var(--ll-primary), rgba(83,99,70,0.3))` }} />

            <div className="p-5 space-y-5">
              {/* Summary */}
              {intelligence.summary && (
                <p style={{
                  fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 15,
                  lineHeight: 1.75, color: "var(--ll-on-surface)",
                }}>
                  {intelligence.summary}
                </p>
              )}

              {/* Score bars */}
              <div className="space-y-4">
                <ScoreBar label="Mood"   value={intelligence.moodLevel}   color="var(--ll-primary)"   delay={0} />
                <ScoreBar label="Energy" value={intelligence.energyLevel} color="var(--ll-secondary)" delay={100} />
                <ScoreBar label="Stress" value={intelligence.stressLevel} color="var(--ll-tertiary)"  delay={200} />
              </div>
            </div>
          </div>
        )}

        {/* Generate button */}
        {!intelligence && !loadingIntel && reflections.length > 0 && (
          <button
            type="button"
            onClick={fetchIntelligence}
            className="flex items-center gap-2 px-5 py-3 rounded-full font-semibold text-sm transition-opacity hover:opacity-80"
            style={{ background: "var(--ll-primary)", color: "var(--ll-on-primary)", fontFamily: "Plus Jakarta Sans, sans-serif" }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth={2}>
              <path d="M12 2L13.5 7.5L19 9L13.5 10.5L12 16L10.5 10.5L5 9L10.5 7.5L12 2Z"
                fill="currentColor" stroke="none" />
            </svg>
            Generate Daily Intelligence
          </button>
        )}
      </section>

      {/* ── Health Insights (from journals) ── */}
      {intelligence && intelligence.healthInsights && intelligence.healthInsights.length > 0 && (
        <InsightsList
          title="HEALTH INSIGHTS"
          insights={intelligence.healthInsights}
          iconColor="var(--ll-primary)"
        />
      )}

      {/* ── Oura Insights (from biometric data) ── */}
      {intelligence && intelligence.ouraInsights && intelligence.ouraInsights.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-4">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="9" stroke="var(--ll-secondary)" strokeWidth="2.5" />
              <circle cx="12" cy="12" r="5" stroke="var(--ll-secondary)" strokeWidth="1.5" strokeDasharray="2 2" />
            </svg>
            <h2 style={{
              fontFamily: "Manrope, sans-serif", fontSize: 17, fontWeight: 700,
              color: "var(--ll-on-surface)", letterSpacing: "0.01em",
            }}>
              OURA INSIGHTS
            </h2>
          </div>
          <div className="space-y-3">
            {intelligence.ouraInsights.map((insight, i) => (
              <div key={i}
                className="flex items-start gap-3 rounded-2xl p-4"
                style={{
                  background: "var(--ll-surface-container-lowest)",
                  border: "1px solid var(--ll-outline-variant)",
                }}>
                <div className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                  style={{ background: "rgba(102,89,121,0.12)" }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none"
                    stroke="var(--ll-secondary)" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <p style={{
                  fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 14,
                  lineHeight: 1.6, color: "var(--ll-on-surface)",
                }}>
                  {insight}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
