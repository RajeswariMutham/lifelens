"use client";

import { useState } from "react";
import Link from "next/link";
import { saveMorningCoachSettings, generateMorningCoach } from "@/lib/api";
import type { MorningCoachSettings, SaveMorningCoachSettingsPayload } from "@/types/morningCoach";

// ─── Field helpers ────────────────────────────────────────────────────────────

function SettingsField({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-4" style={{ borderBottom: "1px solid var(--ll-outline-variant)" }}>
      <div className="flex-1 min-w-0">
        <p style={{ fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 14, fontWeight: 600, color: "var(--ll-on-surface)" }}>
          {label}
        </p>
        {hint && (
          <p style={{ fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 12, color: "var(--ll-outline)", marginTop: 2, lineHeight: 1.5 }}>
            {hint}
          </p>
        )}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function TimeInput({
  value,
  onChange,
  placeholder = "HH:MM",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <input
      type="time"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="rounded-xl px-3 py-2 text-sm font-semibold outline-none focus:ring-2"
      style={{
        background: "var(--ll-surface-container)",
        border: "1px solid var(--ll-outline-variant)",
        color: "var(--ll-on-surface)",
        fontFamily: "Plus Jakarta Sans, sans-serif",
        width: 130,
      }}
    />
  );
}

// ─── Toggle ───────────────────────────────────────────────────────────────────

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="relative inline-flex items-center rounded-full transition-colors duration-200 focus:outline-none"
      style={{
        width: 48,
        height: 28,
        background: checked ? "var(--ll-primary)" : "var(--ll-surface-container-high)",
        border: "none",
        cursor: "pointer",
      }}
    >
      <span
        className="inline-block rounded-full transition-transform duration-200"
        style={{
          width: 22,
          height: 22,
          background: "#fff",
          transform: checked ? "translateX(22px)" : "translateX(2px)",
          boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
        }}
      />
    </button>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

interface Props {
  initialSettings: MorningCoachSettings | null;
}

export default function MorningCoachSettingsClient({ initialSettings }: Props) {
  const [form, setForm] = useState({
    enabled: initialSettings?.enabled ?? true,
    preferredWakeTime: initialSettings?.preferredWakeTime ?? "",
    reminderTime: initialSettings?.reminderTime ?? "07:00",
    bedtimeGoal: initialSettings?.bedtimeGoal ?? "",
    notificationChannel: initialSettings?.notificationChannel ?? "in-app",
  });

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [generateDone, setGenerateDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
  }

  async function handleSave() {
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      const payload: SaveMorningCoachSettingsPayload = {
        enabled: form.enabled,
        preferredWakeTime: form.preferredWakeTime || null,
        reminderTime: form.reminderTime || "07:00",
        bedtimeGoal: form.bedtimeGoal || null,
        notificationChannel: form.notificationChannel,
      };
      await saveMorningCoachSettings(payload);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save settings");
    } finally {
      setSaving(false);
    }
  }

  async function handleGenerateNow() {
    setGenerating(true);
    setGenerateDone(false);
    setError(null);
    try {
      await generateMorningCoach();
      setGenerateDone(true);
      setTimeout(() => setGenerateDone(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate coach message");
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="space-y-6">

      {/* Page header */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Link
            href="/dashboard"
            className="flex items-center gap-1 text-sm transition-opacity hover:opacity-70"
            style={{ color: "var(--ll-outline)", fontFamily: "Plus Jakarta Sans, sans-serif", textDecoration: "none" }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 18l-6-6 6-6" />
            </svg>
            Dashboard
          </Link>
        </div>
        <div className="flex items-center gap-3 mt-3">
          <div
            className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
            style={{ background: "rgba(102,94,76,0.12)" }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="4" stroke="var(--ll-tertiary)" strokeWidth="2" />
              <path
                d="M12 2v2M12 20v2M2 12h2M20 12h2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"
                stroke="var(--ll-tertiary)" strokeWidth="2" strokeLinecap="round"
              />
            </svg>
          </div>
          <div>
            <h1 style={{ fontFamily: "Manrope, sans-serif", fontWeight: 800, fontSize: "clamp(22px, 5vw, 30px)", color: "var(--ll-on-surface)", lineHeight: 1.1 }}>
              Morning Coach
            </h1>
            <p style={{ fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 14, color: "var(--ll-on-surface-variant)", marginTop: 2 }}>
              Personalized morning guidance from your sleep &amp; reflection data
            </p>
          </div>
        </div>
      </div>

      {/* Error banner */}
      {error && (
        <div
          className="rounded-2xl px-4 py-3 text-sm"
          style={{ background: "var(--ll-error-container)", color: "var(--ll-on-error-container)", fontFamily: "Plus Jakarta Sans, sans-serif" }}
        >
          {error}
        </div>
      )}

      {/* Settings card */}
      <div
        className="rounded-3xl overflow-hidden"
        style={{
          background: "var(--ll-surface-container-low)",
          border: "1px solid var(--ll-outline-variant)",
          boxShadow: "0 2px 4px rgba(0,0,0,0.04), 0 12px 32px rgba(83,99,70,0.07)",
        }}
      >
        <div style={{ height: 3, background: "linear-gradient(90deg, rgba(255,179,71,0.4), rgba(102,94,76,0.6), rgba(83,99,70,0.3))" }} />

        <div className="px-6 pt-5 pb-2">
          <h2 style={{ fontFamily: "Manrope, sans-serif", fontWeight: 700, fontSize: 16, color: "var(--ll-on-surface)" }}>
            Preferences
          </h2>
        </div>

        <div className="px-6">
          <SettingsField
            label="Enable Morning Coach"
            hint="Generate a personalized coaching message each morning"
          >
            <Toggle checked={form.enabled} onChange={(v) => set("enabled", v)} />
          </SettingsField>

          <SettingsField
            label="Reminder Time"
            hint="Time to auto-generate your morning coach (24h format)"
          >
            <TimeInput value={form.reminderTime} onChange={(v) => set("reminderTime", v)} />
          </SettingsField>

          <SettingsField
            label="Preferred Wake Time"
            hint="Your target wake-up time (used for smart wake suggestions)"
          >
            <TimeInput value={form.preferredWakeTime} onChange={(v) => set("preferredWakeTime", v)} />
          </SettingsField>

          <SettingsField
            label="Bedtime Goal"
            hint="Your target bedtime to protect sleep duration"
          >
            <TimeInput value={form.bedtimeGoal} onChange={(v) => set("bedtimeGoal", v)} />
          </SettingsField>

          <SettingsField
            label="Notification Channel"
            hint="How you want to receive your morning coach"
          >
            <select
              value={form.notificationChannel}
              onChange={(e) => set("notificationChannel", e.target.value)}
              className="rounded-xl px-3 py-2 text-sm font-semibold outline-none"
              style={{
                background: "var(--ll-surface-container)",
                border: "1px solid var(--ll-outline-variant)",
                color: "var(--ll-on-surface)",
                fontFamily: "Plus Jakarta Sans, sans-serif",
                width: 130,
              }}
            >
              <option value="in-app">In-App</option>
              <option value="email" disabled>Email (soon)</option>
              <option value="sms" disabled>SMS (soon)</option>
              <option value="push" disabled>Push (soon)</option>
            </select>
          </SettingsField>
        </div>

        <div className="px-6 py-5">
          <button
            type="button"
            onClick={() => { void handleSave(); }}
            disabled={saving}
            className="flex items-center gap-2 px-6 py-2.5 rounded-full font-semibold text-sm transition-opacity hover:opacity-80 disabled:opacity-50"
            style={{
              background: saved ? "rgba(83,99,70,0.15)" : "var(--ll-primary)",
              color: saved ? "var(--ll-primary)" : "var(--ll-on-primary)",
              fontFamily: "Plus Jakarta Sans, sans-serif",
            }}
          >
            {saving ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                </svg>
                Saving…
              </>
            ) : saved ? (
              "✓ Saved"
            ) : (
              "Save Settings"
            )}
          </button>
        </div>
      </div>

      {/* Generate Now card */}
      <div
        className="rounded-3xl overflow-hidden"
        style={{
          background: "var(--ll-surface-container-low)",
          border: "1px solid var(--ll-outline-variant)",
          boxShadow: "0 2px 4px rgba(0,0,0,0.04), 0 12px 32px rgba(83,99,70,0.07)",
        }}
      >
        <div className="px-6 pt-5 pb-5">
          <h2 style={{ fontFamily: "Manrope, sans-serif", fontWeight: 700, fontSize: 16, color: "var(--ll-on-surface)", marginBottom: 6 }}>
            Generate Now
          </h2>
          <p style={{ fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 13, color: "var(--ll-on-surface-variant)", lineHeight: 1.65, marginBottom: 14 }}>
            Manually trigger today&apos;s morning coach using your latest Oura data and yesterday&apos;s reflections. This will overwrite any existing coach message for today.
          </p>
          <div className="flex items-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={() => { void handleGenerateNow(); }}
              disabled={generating}
              className="flex items-center gap-2 px-5 py-2.5 rounded-full font-semibold text-sm transition-opacity hover:opacity-80 disabled:opacity-50"
              style={{
                background: generateDone ? "rgba(83,99,70,0.15)" : "var(--ll-tertiary)",
                color: generateDone ? "var(--ll-primary)" : "#ffffff",
                fontFamily: "Plus Jakarta Sans, sans-serif",
              }}
            >
              {generating ? (
                <>
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                  </svg>
                  Generating…
                </>
              ) : generateDone ? (
                "✓ Generated"
              ) : (
                <>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="2" />
                    <path d="M12 2v2M12 20v2M2 12h2M20 12h2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                  Generate Morning Coach
                </>
              )}
            </button>
            {generateDone && (
              <Link
                href="/dashboard"
                className="text-sm font-semibold hover:underline underline-offset-2"
                style={{ color: "var(--ll-primary)", fontFamily: "Plus Jakarta Sans, sans-serif", textDecoration: "none" }}
              >
                View on Dashboard →
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Smart Wake placeholder card */}
      <div
        className="rounded-3xl overflow-hidden"
        style={{
          background: "var(--ll-surface-container-low)",
          border: "1px solid var(--ll-outline-variant)",
          boxShadow: "0 2px 4px rgba(0,0,0,0.04), 0 12px 32px rgba(83,99,70,0.07)",
          opacity: 0.7,
        }}
      >
        <div className="px-6 pt-5 pb-5">
          <div className="flex items-center gap-2 mb-3">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--ll-outline)" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 22C6.477 22 2 17.523 2 12S6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6l4 2" />
            </svg>
            <h2 style={{ fontFamily: "Manrope, sans-serif", fontWeight: 700, fontSize: 16, color: "var(--ll-outline)" }}>
              Smart Wake Recommendation
            </h2>
            <span
              className="px-2 py-0.5 rounded-full text-xs font-bold"
              style={{ background: "var(--ll-surface-container-high)", color: "var(--ll-outline)", fontFamily: "Plus Jakarta Sans, sans-serif" }}
            >
              Coming Soon
            </span>
          </div>

          <p style={{ fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 13, color: "var(--ll-outline)", lineHeight: 1.65, marginBottom: 12 }}>
            Uses your last 30 days of Oura data to suggest an optimal wake window and bedtime — no alarm triggered, just guidance.
          </p>

          <div className="space-y-2">
            {[
              { label: "Best Bedtime Window", value: "— — to — —" },
              { label: "Best Wake-Up Window", value: "— — to — —" },
              { label: "Sleep Consistency Score", value: "—" },
            ].map(({ label, value }) => (
              <div key={label} className="flex items-center justify-between rounded-xl px-4 py-3"
                style={{ background: "var(--ll-surface-container)" }}>
                <span style={{ fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 12, fontWeight: 600, color: "var(--ll-outline)" }}>
                  {label}
                </span>
                <span style={{ fontFamily: "Manrope, sans-serif", fontSize: 14, fontWeight: 700, color: "var(--ll-outline)" }}>
                  {value}
                </span>
              </div>
            ))}
          </div>

          <p style={{ fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 12, color: "var(--ll-outline)", fontStyle: "italic", marginTop: 12, lineHeight: 1.6 }}>
            &ldquo;Your best wake-up window appears to be 5:15 AM – 5:45 AM based on your recent sleep timing and readiness patterns.&rdquo;
          </p>
        </div>
      </div>

    </div>
  );
}
