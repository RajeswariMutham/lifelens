"use client";

import React, { useState } from "react";
import {
  getFoodLogsToday,
  createFoodLog,
  updateFoodLog,
  deleteFoodLog,
  analyzeFoodLogRow,
} from "@/lib/api";
import type { FoodLogEntry, FoodItem } from "@/lib/api";

// ─── Types ────────────────────────────────────────────────────────────────────

interface EditItem {
  _key: string;
  name: string;
  quantity: string;
}

interface Draft {
  mealTime: string;
  mealType: string;
  items: EditItem[];
  calories: string;
  proteinLevel: string;
  carbLevel: string;
  sugarLevel: string;
  healthNotes: string;
}

const MEAL_TYPES = ["Breakfast", "Lunch", "Dinner", "Snack", "Mid-morning snack", "Evening snack"];
const LEVELS     = ["Low", "Medium", "High"];

const emptyDraft = (): Draft => ({
  mealTime: "",
  mealType: "Breakfast",
  items: [{ _key: crypto.randomUUID(), name: "", quantity: "" }],
  calories: "",
  proteinLevel: "Medium",
  carbLevel: "Medium",
  sugarLevel: "Low",
  healthNotes: "",
});

function draftFromEntry(e: FoodLogEntry): Draft {
  return {
    mealTime: e.mealTime ?? "",
    mealType: e.mealType ?? "Breakfast",
    items: e.foodItems?.length
      ? e.foodItems.map(fi => ({ _key: crypto.randomUUID(), name: fi.name ?? "", quantity: fi.quantity ?? "" }))
      : [{ _key: crypto.randomUUID(), name: "", quantity: "" }],
    calories: e.totalCalories != null ? String(e.totalCalories) : "",
    proteinLevel: e.proteinLevel ?? "Medium",
    carbLevel: e.carbLevel ?? "Medium",
    sugarLevel: e.sugarLevel ?? "Low",
    healthNotes: e.healthNotes ?? "",
  };
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function levelColor(level: string | null): string {
  if (!level) return "var(--ll-outline)";
  switch (level.toLowerCase()) {
    case "low":    return "var(--ll-primary)";
    case "medium": return "var(--ll-tertiary)";
    case "high":   return "#e05c5c";
    default:       return "var(--ll-outline)";
  }
}

function LevelBadge({ level }: { level: string | null }) {
  if (!level) return <span style={{ color: "var(--ll-outline)", fontSize: 12 }}>—</span>;
  return (
    <span className="px-2 py-0.5 rounded-full text-xs font-semibold capitalize"
      style={{ background: `${levelColor(level)}18`, color: levelColor(level), fontFamily: "Plus Jakarta Sans, sans-serif" }}>
      {level}
    </span>
  );
}

// ─── Summary cards ────────────────────────────────────────────────────────────

function SummaryBar({ logs }: { logs: FoodLogEntry[] }) {
  const totalCals = logs.reduce((s, l) => s + (l.totalCalories ?? 0), 0);
  const dominant = (field: keyof FoodLogEntry): string => {
    const vals = logs.map(l => (l[field] as string | null)).filter(Boolean) as string[];
    if (!vals.length) return "—";
    const c: Record<string, number> = {};
    for (const v of vals) c[v.toLowerCase()] = (c[v.toLowerCase()] ?? 0) + 1;
    const top = Object.entries(c).sort((a, b) => b[1] - a[1])[0][0];
    return top.charAt(0).toUpperCase() + top.slice(1);
  };
  const protein  = dominant("proteinLevel");
  const carbs    = dominant("carbLevel");
  const sugar    = dominant("sugarLevel");
  const rec      = logs.findLast(l => l.nextMealRecommendation)?.nextMealRecommendation ?? null;

  const Card = ({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) => (
    <div className="flex flex-col gap-2 rounded-2xl p-4 flex-1"
      style={{ background: "var(--ll-surface-container-low)", border: "1px solid var(--ll-outline-variant)", minWidth: 130 }}>
      <div className="flex items-center gap-1.5">
        <span style={{ color: levelColor(value === "—" || value.match(/^\d/) ? null : value) }}>{icon}</span>
        <span style={{ fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", color: "var(--ll-outline)" }}>
          {label.toUpperCase()}
        </span>
      </div>
      <span style={{ fontFamily: "Manrope, sans-serif", fontWeight: 800, fontSize: 22,
        color: value.match(/^\d/) ? "var(--ll-on-surface)" : levelColor(value === "—" ? null : value), lineHeight: 1 }}>
        {value}
      </span>
    </div>
  );

  return (
    <div className="space-y-3">
      <div className="flex gap-3 overflow-x-auto pb-1">
        <Card label="Total Calories" value={totalCals > 0 ? `${totalCals}` : "—"}
          icon={<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>} />
        <Card label="Protein" value={protein}
          icon={<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><circle cx="12" cy="12" r="9"/><path strokeLinecap="round" d="M8 12h8M12 8v8"/></svg>} />
        <Card label="Carbs" value={carbs}
          icon={<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" d="M4 6h16M4 12h16M4 18h7"/></svg>} />
        <Card label="Sugar" value={sugar}
          icon={<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><circle cx="12" cy="12" r="9"/><path strokeLinecap="round" d="M12 6v6l4 2"/></svg>} />
      </div>
      {rec && (
        <div className="flex items-start gap-3 rounded-2xl px-4 py-3"
          style={{ background: "rgba(83,99,70,0.07)", border: "1px solid rgba(83,99,70,0.15)" }}>
          <svg className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "var(--ll-primary)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138z"/>
          </svg>
          <div>
            <p style={{ fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", color: "var(--ll-primary)", marginBottom: 3 }}>
              NEXT MEAL RECOMMENDATION
            </p>
            <p style={{ fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 13, color: "var(--ll-on-surface-variant)", lineHeight: 1.6 }}>
              {rec}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Edit form (used for both new & edit) ─────────────────────────────────────

function EditForm({
  draft, setDraft, onSave, onCancel, saving, today,
}: {
  draft: Draft;
  setDraft: (d: Draft) => void;
  onSave: () => void;
  onCancel: () => void;
  saving: boolean;
  today: string;
}) {
  const inputStyle: React.CSSProperties = {
    background: "var(--ll-surface-container)",
    border: "1px solid var(--ll-outline-variant)",
    borderRadius: 10,
    fontFamily: "Plus Jakarta Sans, sans-serif",
    fontSize: 13,
    color: "var(--ll-on-surface)",
    padding: "6px 10px",
    outline: "none",
    width: "100%",
  };
  const selectStyle: React.CSSProperties = { ...inputStyle, cursor: "pointer" };
  const labelStyle: React.CSSProperties = {
    fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 11, fontWeight: 700,
    letterSpacing: "0.07em", color: "var(--ll-outline)", marginBottom: 4,
  };

  const addItem = () =>
    setDraft({ ...draft, items: [...draft.items, { _key: crypto.randomUUID(), name: "", quantity: "" }] });
  const removeItem = (key: string) =>
    setDraft({ ...draft, items: draft.items.filter(i => i._key !== key) });
  const updateItem = (key: string, field: "name" | "quantity", val: string) =>
    setDraft({ ...draft, items: draft.items.map(i => i._key === key ? { ...i, [field]: val } : i) });

  return (
    <div className="px-5 py-5 space-y-4"
      style={{ background: "rgba(83,99,70,0.03)", borderTop: "1px solid var(--ll-outline-variant)" }}>

      {/* Row 1: time + meal type */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <p style={labelStyle}>TIME</p>
          <input style={inputStyle} placeholder="e.g. 08:30 or morning"
            value={draft.mealTime}
            onChange={e => setDraft({ ...draft, mealTime: e.target.value })} />
        </div>
        <div>
          <p style={labelStyle}>MEAL TYPE</p>
          <select style={selectStyle} value={draft.mealType}
            onChange={e => setDraft({ ...draft, mealType: e.target.value })}>
            {MEAL_TYPES.map(t => <option key={t}>{t}</option>)}
          </select>
        </div>
      </div>

      {/* Row 2: food items */}
      <div>
        <p style={labelStyle}>FOOD ITEMS</p>
        <div className="space-y-2">
          {draft.items.map(item => (
            <div key={item._key} className="flex items-center gap-2">
              <input style={{ ...inputStyle, flex: 2 }} placeholder="Food name"
                value={item.name} onChange={e => updateItem(item._key, "name", e.target.value)} />
              <input style={{ ...inputStyle, flex: 1 }} placeholder="Qty"
                value={item.quantity} onChange={e => updateItem(item._key, "quantity", e.target.value)} />
              <button type="button" onClick={() => removeItem(item._key)}
                className="flex items-center justify-center w-7 h-7 rounded-full shrink-0 transition-colors hover:bg-red-50"
                style={{ color: "#e05c5c" }}>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          ))}
          <button type="button" onClick={addItem}
            className="flex items-center gap-1.5 text-xs font-semibold transition-opacity hover:opacity-70"
            style={{ color: "var(--ll-primary)", fontFamily: "Plus Jakarta Sans, sans-serif" }}>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Add item
          </button>
        </div>
      </div>

      {/* Row 3: calories + macro levels */}
      <div className="grid grid-cols-4 gap-3">
        <div>
          <p style={labelStyle}>CALORIES</p>
          <input style={inputStyle} placeholder="kcal" type="number"
            value={draft.calories} onChange={e => setDraft({ ...draft, calories: e.target.value })} />
        </div>
        {(["proteinLevel", "carbLevel", "sugarLevel"] as const).map(field => (
          <div key={field}>
            <p style={labelStyle}>{field === "proteinLevel" ? "PROTEIN" : field === "carbLevel" ? "CARBS" : "SUGAR"}</p>
            <select style={selectStyle} value={draft[field]}
              onChange={e => setDraft({ ...draft, [field]: e.target.value })}>
              {LEVELS.map(l => <option key={l}>{l}</option>)}
            </select>
          </div>
        ))}
      </div>

      {/* Row 4: notes */}
      <div>
        <p style={labelStyle}>AI NOTES</p>
        <textarea style={{ ...inputStyle, resize: "none" }} rows={2} placeholder="Health notes…"
          value={draft.healthNotes} onChange={e => setDraft({ ...draft, healthNotes: e.target.value })} />
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 pt-1">
        <button type="button" disabled={saving} onClick={onSave}
          className="px-4 py-2 rounded-xl text-sm font-semibold transition-opacity hover:opacity-80 disabled:opacity-40"
          style={{ background: "var(--ll-primary)", color: "var(--ll-on-primary)", fontFamily: "Plus Jakarta Sans, sans-serif" }}>
          {saving ? "Saving…" : "Save"}
        </button>
        <button type="button" onClick={onCancel}
          className="px-4 py-2 rounded-xl text-sm font-semibold transition-opacity hover:opacity-70"
          style={{ color: "var(--ll-on-surface-variant)", fontFamily: "Plus Jakarta Sans, sans-serif" }}>
          Cancel
        </button>
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

interface Props { initialLogs: FoodLogEntry[] }

export default function FoodLogClient({ initialLogs }: Props) {
  const [logs, setLogs]             = useState<FoodLogEntry[]>(initialLogs);
  const [editingId, setEditingId]   = useState<string | null>(null); // 'new' | UUID | null
  const [draft, setDraft]           = useState<Draft | null>(null);
  const [saving, setSaving]         = useState(false);
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const today = new Date().toISOString().split("T")[0];

  // ── helpers ─────────────────────────────────────────────────────────────────

  function startEdit(log: FoodLogEntry) {
    setEditingId(log.id);
    setDraft(draftFromEntry(log));
  }
  function startNew() {
    setEditingId("new");
    setDraft(emptyDraft());
  }
  function cancelEdit() {
    setEditingId(null);
    setDraft(null);
  }

  function draftToPayload() {
    if (!draft) return null;
    return {
      reflectionDate: today,
      mealTime: draft.mealTime || null,
      mealType: draft.mealType || null,
      foodItems: draft.items.filter(i => i.name.trim()).map(i => ({
        name: i.name.trim(),
        quantity: i.quantity.trim() || null,
        estimatedCalories: null,
      })) as FoodItem[],
      totalCalories: draft.calories ? parseInt(draft.calories, 10) : null,
      proteinLevel: draft.proteinLevel || null,
      carbLevel: draft.carbLevel || null,
      sugarLevel: draft.sugarLevel || null,
      healthNotes: draft.healthNotes || null,
    };
  }

  async function handleSave() {
    const payload = draftToPayload();
    if (!payload) return;
    setSaving(true);
    try {
      if (editingId === "new") {
        const created = await createFoodLog(payload);
        setLogs(prev => [...prev, created]);
      } else if (editingId) {
        const updated = await updateFoodLog(editingId, payload);
        setLogs(prev => prev.map(l => l.id === editingId ? updated : l));
      }
      cancelEdit();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm("Are you sure you want to delete this food log?")) return;
    try {
      await deleteFoodLog(id);
      setLogs(prev => prev.filter(l => l.id !== id));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Delete failed");
    }
  }

  async function handleAnalyze(id: string) {
    setAnalyzingId(id);
    try {
      const updated = await analyzeFoodLogRow(id);
      setLogs(prev => prev.map(l => l.id === id ? updated : l));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Analysis failed");
    } finally {
      setAnalyzingId(null);
    }
  }

  async function handleRefresh() {
    setRefreshing(true);
    try {
      const fresh = await getFoodLogsToday();
      setLogs(fresh);
    } catch { /* ignore */ }
    finally { setRefreshing(false); }
  }

  const todayLabel = new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });

  // ── render ───────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="fade-up flex items-start justify-between">
        <div>
          <h1 style={{ fontFamily: "Manrope, sans-serif", fontWeight: 800, fontSize: "clamp(24px,5vw,34px)", lineHeight: 1.15, letterSpacing: "-0.02em", color: "var(--ll-on-surface)" }}>
            Food Log
          </h1>
          <p style={{ fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 14, color: "var(--ll-on-surface-variant)", marginTop: 4 }}>{todayLabel}</p>
        </div>
        <button type="button" disabled={refreshing} onClick={handleRefresh}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-opacity hover:opacity-80 disabled:opacity-40 mt-1"
          style={{ background: "var(--ll-surface-container-high)", color: "var(--ll-on-surface-variant)", fontFamily: "Plus Jakarta Sans, sans-serif" }}>
          <svg className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
          </svg>
          {refreshing ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      {/* Summary */}
      <section className="fade-up-2"><SummaryBar logs={logs} /></section>

      {/* Table */}
      <section className="fade-up-3">
        <div className="rounded-3xl overflow-hidden"
          style={{ border: "1px solid var(--ll-outline-variant)", boxShadow: "0 2px 4px rgba(0,0,0,0.04)" }}>

          {/* Table header row */}
          <div className="flex items-center justify-between px-5 py-4"
            style={{ background: "var(--ll-surface-container)", borderBottom: "1px solid var(--ll-outline-variant)" }}>
            <h2 style={{ fontFamily: "Manrope, sans-serif", fontWeight: 800, fontSize: 16, color: "var(--ll-on-surface)" }}>
              Today&apos;s Meals
            </h2>
            <button type="button" onClick={startNew}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-semibold transition-opacity hover:opacity-80"
              style={{ background: "var(--ll-primary)", color: "var(--ll-on-primary)", fontFamily: "Plus Jakarta Sans, sans-serif" }}>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4"/>
              </svg>
              Add Food Log
            </button>
          </div>

          <div style={{ background: "var(--ll-surface-container-low)" }}>
            {/* New row form */}
            {editingId === "new" && draft && (
              <EditForm draft={draft} setDraft={setDraft}
                onSave={handleSave} onCancel={cancelEdit} saving={saving} today={today} />
            )}

            {logs.length === 0 && editingId !== "new" ? (
              <div className="px-6 py-12 text-center">
                <p style={{ fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 14, color: "var(--ll-outline)", fontStyle: "italic" }}>
                  No food entries today. Click &ldquo;Add Food Log&rdquo; or speak a reflection that mentions food.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full" style={{ borderCollapse: "collapse", minWidth: 760 }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid var(--ll-outline-variant)" }}>
                      {["Time", "Meal Type", "Food Items", "Calories", "Protein", "Carbs", "Sugar", "AI Notes", ""].map(col => (
                        <th key={col} className="text-left px-4 py-3"
                          style={{ fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 11, fontWeight: 700,
                            letterSpacing: "0.08em", color: "var(--ll-outline)", whiteSpace: "nowrap" }}>
                          {col.toUpperCase()}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {logs.map((log, idx) => (
                      <React.Fragment key={log.id}>
                        {/* View row */}
                        <tr
                          style={{ borderBottom: editingId === log.id ? "none" : "1px solid var(--ll-outline-variant)",
                            background: idx % 2 === 0 ? "transparent" : "rgba(83,99,70,0.02)" }}>

                          <td className="px-4 py-3 whitespace-nowrap">
                            <span style={{ fontFamily: "Manrope, sans-serif", fontSize: 13, fontWeight: 600, color: "var(--ll-on-surface-variant)" }}>
                              {log.mealTime ?? "—"}
                            </span>
                          </td>

                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className="px-2.5 py-1 rounded-full text-xs font-semibold capitalize"
                              style={{ background: "var(--ll-primary-container)", color: "var(--ll-on-primary-container)", fontFamily: "Plus Jakarta Sans, sans-serif" }}>
                              {log.mealType ?? "—"}
                            </span>
                          </td>

                          <td className="px-4 py-3" style={{ maxWidth: 200 }}>
                            {log.foodItems?.length ? (
                              <div className="space-y-0.5">
                                {log.foodItems.map((fi, i) => (
                                  <div key={i} style={{ fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 13, color: "var(--ll-on-surface)" }}>
                                    <span style={{ fontWeight: 500 }}>{fi.name}</span>
                                    {fi.quantity && <span style={{ color: "var(--ll-outline)", marginLeft: 4, fontSize: 11 }}>{fi.quantity}</span>}
                                  </div>
                                ))}
                              </div>
                            ) : <span style={{ color: "var(--ll-outline)", fontSize: 13 }}>—</span>}
                          </td>

                          <td className="px-4 py-3 whitespace-nowrap">
                            <span style={{ fontFamily: "Manrope, sans-serif", fontWeight: 700, fontSize: 14, color: "var(--ll-on-surface)" }}>
                              {log.totalCalories != null ? `${log.totalCalories} kcal` : "—"}
                            </span>
                          </td>

                          <td className="px-4 py-3"><LevelBadge level={log.proteinLevel} /></td>
                          <td className="px-4 py-3"><LevelBadge level={log.carbLevel} /></td>
                          <td className="px-4 py-3"><LevelBadge level={log.sugarLevel} /></td>

                          <td className="px-4 py-3" style={{ maxWidth: 180 }}>
                            <p className="line-clamp-2"
                              style={{ fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 12, color: "var(--ll-on-surface-variant)", lineHeight: 1.5 }}>
                              {log.healthNotes ?? "—"}
                            </p>
                          </td>

                          {/* Action buttons */}
                          <td className="px-4 py-3 whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              {/* Edit */}
                              <button type="button" onClick={() => startEdit(log)}
                                disabled={editingId !== null}
                                className="px-2.5 py-1 rounded-lg text-xs font-semibold transition-opacity hover:opacity-70 disabled:opacity-30"
                                style={{ background: "var(--ll-surface-container-high)", color: "var(--ll-on-surface-variant)", fontFamily: "Plus Jakarta Sans, sans-serif" }}>
                                Edit
                              </button>

                              {/* Analyze */}
                              <button type="button" onClick={() => handleAnalyze(log.id)}
                                disabled={analyzingId === log.id || editingId !== null}
                                className="px-2.5 py-1 rounded-lg text-xs font-semibold transition-opacity hover:opacity-70 disabled:opacity-30 flex items-center gap-1"
                                style={{ background: "rgba(83,99,70,0.1)", color: "var(--ll-primary)", fontFamily: "Plus Jakarta Sans, sans-serif" }}>
                                {analyzingId === log.id ? (
                                  <><svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/></svg>AI…</>
                                ) : "Analyze AI"}
                              </button>

                              {/* Delete */}
                              <button type="button" onClick={() => handleDelete(log.id)}
                                disabled={editingId !== null}
                                className="px-2.5 py-1 rounded-lg text-xs font-semibold transition-opacity hover:opacity-70 disabled:opacity-30"
                                style={{ background: "rgba(224,92,92,0.08)", color: "#e05c5c", fontFamily: "Plus Jakarta Sans, sans-serif" }}>
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>

                        {/* Inline edit form */}
                        {editingId === log.id && draft && (
                          <tr>
                            <td colSpan={9} style={{ padding: 0 }}>
                              <EditForm draft={draft} setDraft={setDraft}
                                onSave={handleSave} onCancel={cancelEdit} saving={saving} today={today} />
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
