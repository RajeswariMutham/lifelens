"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createReflection, analyzeJournal } from "@/lib/api";
import type { CreateReflectionPayload, Reflection } from "@/types/reflection";
import LevelPicker from "@/components/LevelPicker";
import VoiceRecorder from "@/components/VoiceRecorder";
import { localTodayString } from "@/lib/dates";

const STORAGE_KEY = "lifelens_pending_journal";

interface ReflectionFormProps {
  onCreated: (reflection: Reflection) => void;
}

function makeEmptyForm() {
  return {
    reflectionDate: localTodayString(),
    journalText: "",
    moodLevel: null as number | null,
    energyLevel: null as number | null,
    stressLevel: null as number | null,
  };
}

// ─── Spinner icon ─────────────────────────────────────────────────────────────
function Spinner({ className }: { className?: string }) {
  return (
    <svg
      className={`animate-spin ${className ?? "w-4 h-4"}`}
      fill="none" viewBox="0 0 24 24"
    >
      <circle className="opacity-25" cx="12" cy="12" r="10"
        stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor"
        d="M4 12a8 8 0 018-8v8z" />
    </svg>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function ReflectionForm({ onCreated }: ReflectionFormProps) {
  const [form, setForm] = useState(makeEmptyForm);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // AI analysis state
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [aiInsights, setAiInsights] = useState<string[]>([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);

  // Prevents the effect from running more than once on mount
  const hydratedRef = useRef(false);

  // ── On mount: read pending transcript from localStorage ────────────────────
  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;

    const pending = localStorage.getItem(STORAGE_KEY);
    if (!pending?.trim()) return;

    const transcript = pending.trim();
    localStorage.removeItem(STORAGE_KEY);

    // Show the text immediately
    setForm((f) => ({ ...f, journalText: transcript }));

    // Auto-trigger AI analysis
    runAiAnalysis(transcript, localTodayString());
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function runAiAnalysis(journal: string, date: string) {
    if (!journal.trim()) return;
    setAnalyzing(true);
    setAnalyzeError(null);
    setAiSummary(null);
    setAiInsights([]);

    analyzeJournal(journal, date)
      .then((result) => {
        setAiSummary(result.summary ?? null);
        setAiInsights(Array.isArray(result.keyInsights) ? result.keyInsights : []);
        setForm((f) => ({
          ...f,
          moodLevel: result.moodLevel ?? f.moodLevel,
          energyLevel: result.energyLevel ?? f.energyLevel,
          stressLevel: result.stressLevel ?? f.stressLevel,
        }));
      })
      .catch((err) => {
        setAnalyzeError(
          err instanceof Error
            ? err.message
            : "AI analysis failed — you can set levels manually."
        );
      })
      .finally(() => setAnalyzing(false));
  }

  // Appends each voice segment to the journal field
  const handleTranscript = useCallback((text: string) => {
    setForm((f) => ({
      ...f,
      journalText: f.journalText ? `${f.journalText} ${text}` : text,
    }));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaveError(null);
    setSaveSuccess(false);

    const payload: CreateReflectionPayload = {
      reflectionDate: form.reflectionDate,
      journalText: form.journalText,
      moodLevel: form.moodLevel,
      energyLevel: form.energyLevel,
      stressLevel: form.stressLevel,
    };

    try {
      const created = await createReflection(payload);
      onCreated(created);
      setSaveSuccess(true);
      setForm(makeEmptyForm());
      setAiSummary(null);
      setAiInsights([]);
      hydratedRef.current = false; // allow re-hydration if user records again
      setTimeout(() => setSaveSuccess(false), 5000);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <form onSubmit={handleSubmit} className="space-y-5">

      {/* ── Banners ── */}
      {saveSuccess && (
        <div className="flex items-center gap-2 rounded-2xl px-4 py-3 text-sm"
          style={{ background: "#d1fae5", color: "#065f46", border: "1px solid #6ee7b7" }}>
          <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24"
            stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
          Reflection saved!
        </div>
      )}
      {saveError && (
        <div className="flex items-center gap-2 rounded-2xl px-4 py-3 text-sm"
          style={{ background: "var(--ll-error-container)", color: "var(--ll-on-error-container)",
            border: "1px solid rgba(186,26,26,0.2)" }}>
          <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24"
            stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round"
              d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {saveError}
        </div>
      )}

      {/* ── AI: loading ── */}
      {analyzing && (
        <div className="flex items-center gap-3 rounded-2xl px-4 py-3 text-sm"
          style={{ background: "var(--ll-surface-container)",
            color: "var(--ll-on-surface-variant)",
            border: "1px solid var(--ll-outline-variant)" }}>
          <Spinner className="w-4 h-4" />
          <span style={{ fontFamily: "Plus Jakarta Sans, sans-serif" }}>
            LifeLens AI is analysing your reflection…
          </span>
        </div>
      )}

      {analyzeError && (
        <div className="rounded-2xl px-4 py-3 text-sm"
          style={{ background: "rgba(255,200,0,0.12)", color: "#92400e",
            border: "1px solid rgba(146,64,14,0.2)" }}>
          ⚠ {analyzeError}
        </div>
      )}

      {/* ── AI: results card ── */}
      {aiSummary && !analyzing && (
        <div className="rounded-2xl p-5 relative overflow-hidden"
          style={{ background: "rgba(83,99,70,0.07)",
            border: "1px solid rgba(83,99,70,0.2)" }}>
          {/* Accent bar */}
          <div className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl"
            style={{ background:
              "linear-gradient(90deg, rgba(83,99,70,0.2), var(--ll-primary), rgba(83,99,70,0.2))" }} />

          <div className="flex items-start gap-3 mt-1">
            {/* Bulb icon */}
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
              stroke="var(--ll-primary)" strokeWidth={2} className="shrink-0 mt-0.5">
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3
                   m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547
                   A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531
                   c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
            </svg>

            <div className="flex-1 min-w-0">
              <p className="font-semibold mb-2"
                style={{ fontSize: "11px", letterSpacing: "0.08em",
                  color: "var(--ll-primary)", fontFamily: "Plus Jakarta Sans, sans-serif" }}>
                AI DAILY INSIGHT
              </p>
              <p style={{ fontSize: "14px", color: "var(--ll-on-surface)",
                lineHeight: 1.65, fontFamily: "Plus Jakarta Sans, sans-serif" }}>
                {aiSummary}
              </p>

              {/* Key insights */}
              {aiInsights.length > 0 && (
                <ul className="mt-3 space-y-1.5">
                  {aiInsights.map((insight, i) => (
                    <li key={i} className="flex items-start gap-2"
                      style={{ fontSize: "13px", color: "var(--ll-on-surface-variant)",
                        fontFamily: "Plus Jakarta Sans, sans-serif" }}>
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ background: "var(--ll-primary)" }} />
                      {insight}
                    </li>
                  ))}
                </ul>
              )}

              <p className="mt-3" style={{ fontSize: "12px", color: "var(--ll-outline)" }}>
                Scores pre-filled by AI — review and adjust below before saving.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── Form card ── */}
      <div className="glass-card atmospheric-shadow rounded-2xl p-4 sm:p-6 space-y-6"
        style={{ borderRadius: "24px" }}>

        {/* Date */}
        <div>
          <label htmlFor="reflectionDate" className="block font-semibold mb-1.5"
            style={{ fontSize: "13px", color: "var(--ll-on-surface-variant)",
              fontFamily: "Plus Jakarta Sans, sans-serif" }}>
            Reflection Date <span style={{ color: "var(--ll-error)" }}>*</span>
          </label>
          <input
            id="reflectionDate"
            type="date"
            required
            value={form.reflectionDate}
            max={localTodayString()}
            onChange={(e) => setForm((f) => ({ ...f, reflectionDate: e.target.value }))}
            className="w-full sm:w-56 rounded-xl px-3 py-2 text-sm focus:outline-none transition"
            style={{ border: "1px solid var(--ll-outline-variant)",
              background: "var(--ll-surface-container)",
              color: "var(--ll-on-surface)",
              fontFamily: "Plus Jakarta Sans, sans-serif" }}
          />
        </div>

        {/* Journal + Voice Recorder */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="journalText" className="font-semibold"
              style={{ fontSize: "13px", color: "var(--ll-on-surface-variant)",
                fontFamily: "Plus Jakarta Sans, sans-serif" }}>
              Journal
            </label>
            <VoiceRecorder onTranscript={handleTranscript} />
          </div>
          <textarea
            id="journalText"
            rows={5}
            placeholder="How was your day? Speak your mind or type here."
            value={form.journalText}
            onChange={(e) => setForm((f) => ({ ...f, journalText: e.target.value }))}
            className="w-full rounded-xl px-3 py-2.5 text-sm resize-none focus:outline-none transition"
            style={{ border: "1px solid var(--ll-outline-variant)",
              background: "var(--ll-surface-container)",
              color: "var(--ll-on-surface)",
              fontFamily: "Plus Jakarta Sans, sans-serif",
              lineHeight: 1.6 }}
          />
        </div>

        {/* Level pickers */}
        <div className="grid grid-cols-1 gap-5">
          <LevelPicker
            label="Mood Level"
            value={form.moodLevel}
            onChange={(v) => setForm((f) => ({ ...f, moodLevel: v }))}
            lowLabel="Very low"
            highLabel="Excellent"
            colorClass="bg-green-100 text-green-700"
          />
          <LevelPicker
            label="Energy Level"
            value={form.energyLevel}
            onChange={(v) => setForm((f) => ({ ...f, energyLevel: v }))}
            lowLabel="Exhausted"
            highLabel="Full energy"
            colorClass="bg-blue-100 text-blue-700"
          />
          <LevelPicker
            label="Stress Level"
            value={form.stressLevel}
            onChange={(v) => setForm((f) => ({ ...f, stressLevel: v }))}
            lowLabel="No stress"
            highLabel="Extremely stressed"
            colorClass="bg-rose-100 text-rose-700"
          />
        </div>

        {/* Save button */}
        <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <button
            type="submit"
            disabled={saving || analyzing}
            className="touch-target inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full font-semibold text-sm
                       transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            style={{ background: "var(--ll-primary)", color: "var(--ll-on-primary)",
              fontFamily: "Plus Jakarta Sans, sans-serif", letterSpacing: "0.04em" }}
          >
            {saving ? (
              <><Spinner /> Saving…</>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24"
                  stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                Save Reflection
              </>
            )}
          </button>

          {/* Manually re-run AI on existing text */}
          {form.journalText.trim() && !analyzing && (
            <button
              type="button"
              onClick={() => runAiAnalysis(form.journalText, form.reflectionDate)}
              className="text-sm underline-offset-2 hover:underline transition-colors"
              style={{ color: "var(--ll-primary)", fontFamily: "Plus Jakarta Sans, sans-serif" }}
            >
              Re-analyse with AI
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
