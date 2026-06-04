"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { getUserProfile } from "@/lib/api";
import type { UserProfileResponse } from "@/lib/api";

// ─── Section card ─────────────────────────────────────────────────────────────

function ProfileSection({
  title,
  icon,
  items,
  emptyText,
  accentColor = "var(--ll-primary)",
  itemStyle = "bullet",
}: {
  title: string;
  icon: React.ReactNode;
  items: string[];
  emptyText: string;
  accentColor?: string;
  itemStyle?: "bullet" | "check" | "chip";
}) {
  return (
    <div
      className="rounded-3xl overflow-hidden"
      style={{
        background: "var(--ll-surface-container-low)",
        border: "1px solid var(--ll-outline-variant)",
        boxShadow: "0 2px 4px rgba(0,0,0,0.04), 0 12px 32px rgba(83,99,70,0.07)",
      }}
    >
      <div style={{ height: 3, background: `linear-gradient(90deg, ${accentColor}55, ${accentColor}, ${accentColor}33)` }} />
      <div className="px-6 pt-5 pb-6">
        <div className="flex items-center gap-2 mb-4">
          {icon}
          <h2 style={{ fontFamily: "Manrope, sans-serif", fontWeight: 800, fontSize: 17, color: "var(--ll-on-surface)" }}>
            {title}
          </h2>
          {items.length > 0 && (
            <span
              className="ml-auto px-2 py-0.5 rounded-full text-xs font-bold"
              style={{ background: `${accentColor}18`, color: accentColor, fontFamily: "Plus Jakarta Sans, sans-serif" }}
            >
              {items.length}
            </span>
          )}
        </div>

        {items.length === 0 ? (
          <p style={{ fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 13, color: "var(--ll-outline)", fontStyle: "italic", lineHeight: 1.6 }}>
            {emptyText}
          </p>
        ) : itemStyle === "chip" ? (
          <div className="flex flex-wrap gap-2">
            {items.map((item, i) => (
              <span
                key={i}
                className="px-3 py-1.5 rounded-2xl text-sm leading-snug"
                style={{
                  background: `${accentColor}12`,
                  color: "var(--ll-on-surface)",
                  fontFamily: "Plus Jakarta Sans, sans-serif",
                  border: `1px solid ${accentColor}25`,
                  fontSize: 13,
                }}
              >
                {item}
              </span>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item, i) => (
              <div key={i} className="flex items-start gap-3">
                {itemStyle === "check" ? (
                  <svg className="w-4 h-4 shrink-0 mt-0.5" style={{ color: accentColor }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  <span className="w-2 h-2 rounded-full shrink-0 mt-1.5" style={{ background: accentColor }} />
                )}
                <p style={{ fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 13, color: "var(--ll-on-surface-variant)", lineHeight: 1.65 }}>
                  {item}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Stat chip ────────────────────────────────────────────────────────────────

function StatChip({ label, value }: { label: string; value: number }) {
  if (value === 0) return null;
  return (
    <span
      className="px-3 py-1 rounded-full text-xs font-semibold"
      style={{
        background: "rgba(83,99,70,0.1)",
        color: "var(--ll-primary)",
        fontFamily: "Plus Jakarta Sans, sans-serif",
      }}
    >
      {value} {label}
    </span>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

interface Props {
  initialProfile: UserProfileResponse | null;
}

export default function ProfileClient({ initialProfile }: Props) {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfileResponse | null>(initialProfile);
  const [refreshing, setRefreshing] = useState(false);

  const total = profile
    ? (profile.personalityTraits?.length ?? 0) +
      (profile.habitPatterns?.length ?? 0) +
      (profile.energyPatterns?.length ?? 0) +
      (profile.stressPatterns?.length ?? 0) +
      (profile.growthInsights?.length ?? 0)
    : 0;

  async function handleRefresh() {
    setRefreshing(true);
    try {
      const fresh = await getUserProfile();
      setProfile(fresh);
      router.refresh();
    } catch {
      /* silently ignore */
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <div className="space-y-6">

      {/* ── Header ── */}
      <section className="fade-up">
        <div className="flex items-start justify-between">
          <div>
            <h1 style={{ fontFamily: "Manrope, sans-serif", fontWeight: 800, fontSize: "clamp(26px,5vw,36px)", lineHeight: 1.15, letterSpacing: "-0.02em", color: "var(--ll-on-surface)" }}>
              My Profile
            </h1>
            <p style={{ fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 15, color: "var(--ll-on-surface-variant)", marginTop: 5 }}>
              Built from your reflections over time
            </p>
            {total > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                <StatChip label="traits"   value={profile?.personalityTraits?.length ?? 0} />
                <StatChip label="habits"   value={profile?.habitPatterns?.length ?? 0} />
                <StatChip label="insights" value={(profile?.energyPatterns?.length ?? 0) + (profile?.stressPatterns?.length ?? 0) + (profile?.growthInsights?.length ?? 0)} />
              </div>
            )}
          </div>
          <button
            type="button"
            disabled={refreshing}
            onClick={handleRefresh}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-opacity hover:opacity-80 disabled:opacity-40 shrink-0 mt-1"
            style={{ background: "var(--ll-surface-container-high)", color: "var(--ll-on-surface-variant)", fontFamily: "Plus Jakarta Sans, sans-serif" }}
          >
            <svg className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
        </div>

        {total === 0 && (
          <div
            className="mt-5 rounded-3xl px-6 py-5"
            style={{ background: "rgba(83,99,70,0.06)", border: "1px dashed var(--ll-outline-variant)" }}
          >
            <p style={{ fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 14, color: "var(--ll-on-surface-variant)", lineHeight: 1.7 }}>
              Your profile will build automatically as you record reflections on the Dashboard. After each reflection is analysed, LifeLens extracts patterns and adds them here.
            </p>
            <p style={{ fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 13, color: "var(--ll-primary)", marginTop: 8, fontWeight: 600 }}>
              Record a reflection to get started →
            </p>
          </div>
        )}
      </section>

      {/* ── Personality Traits ── */}
      <section className="fade-up-2">
        <ProfileSection
          title="Personality Traits"
          icon={
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path d="M12 2a5 5 0 100 10A5 5 0 0012 2zM4 20a8 8 0 0116 0" stroke="var(--ll-primary)" strokeWidth="2" strokeLinecap="round" />
            </svg>
          }
          items={profile?.personalityTraits ?? []}
          emptyText="Speak more reflections — LifeLens will identify your personality patterns here."
          accentColor="var(--ll-primary)"
          itemStyle="chip"
        />
      </section>

      {/* ── Habit Patterns ── */}
      <section className="fade-up-3">
        <ProfileSection
          title="Habit Patterns"
          icon={
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" stroke="var(--ll-secondary)" strokeWidth="2" strokeLinecap="round" />
            </svg>
          }
          items={profile?.habitPatterns ?? []}
          emptyText="Your recurring habits — meditation, yoga, food patterns — will appear here as you reflect."
          accentColor="var(--ll-secondary)"
          itemStyle="check"
        />
      </section>

      {/* ── Energy Patterns ── */}
      <section className="fade-up-4">
        <ProfileSection
          title="Energy Patterns"
          icon={
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" stroke="var(--ll-primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          }
          items={profile?.energyPatterns ?? []}
          emptyText="Patterns about what boosts or drains your energy will surface here over time."
          accentColor="var(--ll-primary)"
          itemStyle="bullet"
        />
      </section>

      {/* ── Stress Patterns ── */}
      <section className="fade-up-4">
        <ProfileSection
          title="Stress Patterns"
          icon={
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" stroke="var(--ll-tertiary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M12 9v4M12 17h.01" stroke="var(--ll-tertiary)" strokeWidth="2" strokeLinecap="round" />
            </svg>
          }
          items={profile?.stressPatterns ?? []}
          emptyText="Your stress contributors will be identified here as patterns emerge across reflections."
          accentColor="var(--ll-tertiary)"
          itemStyle="bullet"
        />
      </section>

      {/* ── Growth Insights ── */}
      <section className="fade-up-4">
        <ProfileSection
          title="Growth Insights"
          icon={
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path d="M12 20V10M18 20V4M6 20v-4" stroke="var(--ll-secondary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          }
          items={profile?.growthInsights ?? []}
          emptyText="Opportunities for personal growth identified from your reflections will appear here."
          accentColor="var(--ll-secondary)"
          itemStyle="check"
        />
      </section>

      {total > 0 && (
        <p
          className="fade-up-4 text-center pb-2"
          style={{ fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 11, color: "var(--ll-outline)" }}
        >
          Confidence grows with every reflection you record
        </p>
      )}
    </div>
  );
}
