"use client";

import { useState } from "react";
import Link from "next/link";
import { getOuraDebugInfo, sync30DaysOura } from "@/lib/api";
import type { OuraDebugInfo, OuraDataSummary } from "@/types/ouraDebug";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function fmt(date: string | null) {
  if (!date) return "—";
  return new Date(date + "T00:00:00").toLocaleDateString(undefined, {
    month: "short", day: "numeric", year: "numeric",
  });
}

function fmtSync(ts: string | null) {
  if (!ts) return "Never";
  const d = new Date(ts);
  return d.toLocaleString(undefined, {
    month: "short", day: "numeric",
    hour: "numeric", minute: "2-digit", hour12: true,
  });
}

function statusColor(count: number) {
  if (count >= 25) return "var(--ll-primary)";
  if (count >= 10) return "var(--ll-tertiary)";
  return "#e05c5c";
}

function statusLabel(count: number) {
  if (count >= 25) return "Good";
  if (count >= 10) return "Partial";
  if (count > 0)   return "Low";
  return "Empty";
}

// ─── Data type row ────────────────────────────────────────────────────────────

function DataTypeCard({
  label,
  icon,
  summary,
}: {
  label: string;
  icon: React.ReactNode;
  summary: OuraDataSummary;
}) {
  const color = statusColor(summary.count);
  const badge = statusLabel(summary.count);

  return (
    <div
      className="rounded-2xl p-4 space-y-3"
      style={{ background: "var(--ll-surface-container-low)", border: "1px solid var(--ll-outline-variant)" }}
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span style={{ color }}>{icon}</span>
          <span className="text-sm font-bold" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-on-surface)" }}>
            {label}
          </span>
        </div>
        <span
          className="px-2.5 py-0.5 rounded-full text-xs font-bold"
          style={{ background: `${color}18`, color, fontFamily: "Plus Jakarta Sans, sans-serif", border: `1px solid ${color}30` }}
        >
          {badge}
        </span>
      </div>

      {/* Count */}
      <div className="flex items-baseline gap-1.5">
        <span className="font-extrabold" style={{ fontFamily: "Manrope, sans-serif", fontSize: "clamp(28px,7vw,36px)", color, lineHeight: 1 }}>
          {summary.count}
        </span>
        <span className="text-xs" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-outline)" }}>
          records
        </span>
      </div>

      {/* Date range */}
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-xl px-3 py-2" style={{ background: "var(--ll-surface-container)" }}>
          <p className="text-xs font-bold mb-0.5" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", letterSpacing: "0.07em", color: "var(--ll-outline)" }}>
            EARLIEST
          </p>
          <p className="text-sm font-semibold" style={{ fontFamily: "Manrope, sans-serif", color: "var(--ll-on-surface)" }}>
            {fmt(summary.earliest)}
          </p>
        </div>
        <div className="rounded-xl px-3 py-2" style={{ background: "var(--ll-surface-container)" }}>
          <p className="text-xs font-bold mb-0.5" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", letterSpacing: "0.07em", color: "var(--ll-outline)" }}>
            LATEST
          </p>
          <p className="text-sm font-semibold" style={{ fontFamily: "Manrope, sans-serif", color: "var(--ll-on-surface)" }}>
            {fmt(summary.latest)}
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

interface Props {
  initialInfo: OuraDebugInfo | null;
  initialError: string | null;
}

export default function OuraDebugClient({ initialInfo, initialError }: Props) {
  const [info, setInfo]           = useState<OuraDebugInfo | null>(initialInfo);
  const [error, setError]         = useState<string | null>(initialError);
  const [refreshing, setRefreshing] = useState(false);
  const [syncing, setSyncing]     = useState(false);
  const [syncResult, setSyncResult] = useState<string | null>(null);

  async function handleRefresh() {
    setRefreshing(true);
    setError(null);
    setSyncResult(null);
    try {
      setInfo(await getOuraDebugInfo());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Refresh failed");
    } finally {
      setRefreshing(false);
    }
  }

  async function handleSync30Days() {
    setSyncing(true);
    setError(null);
    setSyncResult(null);
    try {
      const result = await sync30DaysOura();
      setSyncResult(
        `Synced: sleep ${result.sleepSaved}, readiness ${result.readinessSaved}, activity ${result.activitySaved}, stress ${result.stressSaved}`
      );
      // Refresh counts after sync
      setInfo(await getOuraDebugInfo());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sync failed");
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="space-y-6 fade-up">

      {/* Header */}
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

        <div className="flex items-start justify-between gap-3 mt-3 flex-wrap">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl flex items-center justify-center shrink-0"
                style={{ background: "rgba(83,99,70,0.12)" }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="9" stroke="var(--ll-primary)" strokeWidth="2.5" />
                  <circle cx="12" cy="12" r="5" stroke="var(--ll-primary)" strokeWidth="1.5" strokeDasharray="2 2" />
                </svg>
              </div>
              <h1 className="font-extrabold" style={{ fontFamily: "Manrope, sans-serif", fontSize: "clamp(22px,5vw,30px)", color: "var(--ll-on-surface)" }}>
                Oura Debug
              </h1>
            </div>
            <p className="text-sm mt-1.5" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-on-surface-variant)", marginLeft: 44 }}>
              Verify data quality before AI analysis
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold transition-opacity hover:opacity-80 disabled:opacity-40 min-h-[40px] shrink-0"
            style={{ background: "var(--ll-surface-container-high)", color: "var(--ll-on-surface-variant)", fontFamily: "Plus Jakarta Sans, sans-serif" }}
          >
            <svg className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
            </svg>
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
        </div>
      </div>

      {/* Error banner */}
      {error && (
        <div className="rounded-2xl px-4 py-3 text-sm" style={{ background: "var(--ll-error-container)", color: "var(--ll-on-error-container)", fontFamily: "Plus Jakarta Sans, sans-serif" }}>
          {error}
        </div>
      )}

      {/* Connection + Last Sync status */}
      <div
        className="rounded-3xl overflow-hidden"
        style={{ background: "var(--ll-surface-container-lowest)", border: "1px solid var(--ll-outline-variant)", boxShadow: "0 2px 4px rgba(0,0,0,0.04), 0 12px 32px rgba(83,99,70,0.08)" }}
      >
        <div style={{ height: 3, background: "linear-gradient(90deg, rgba(83,99,70,0.3), var(--ll-primary), rgba(102,89,121,0.3))" }} />
        <div className="px-5 py-4 flex items-center justify-between gap-4 flex-wrap">
          {/* Connection status */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ background: info?.connected ? "var(--ll-primary)" : "#e05c5c" }}
              />
              <span className="text-sm font-semibold" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-on-surface)" }}>
                {info?.connected ? "Oura Connected" : "Not Connected"}
              </span>
            </div>
            <div style={{ width: 1, height: 20, background: "var(--ll-outline-variant)" }} />
            <div>
              <span className="text-xs" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-outline)" }}>
                Last sync:&nbsp;
              </span>
              <span className="text-xs font-semibold" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-on-surface-variant)" }}>
                {fmtSync(info?.lastSyncAt ?? null)}
              </span>
            </div>
          </div>

          {/* Total records */}
          {info && (
            <div className="flex items-center gap-1.5">
              <span className="text-xs" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-outline)" }}>Total:</span>
              <span className="font-bold text-sm" style={{ fontFamily: "Manrope, sans-serif", color: "var(--ll-primary)" }}>
                {info.sleep.count + info.readiness.count + info.activity.count + info.stress.count}
              </span>
              <span className="text-xs" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-outline)" }}>records</span>
            </div>
          )}
        </div>
      </div>

      {/* Data type cards — 2-col grid on sm+ */}
      {info ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <DataTypeCard
            label="Sleep"
            summary={info.sleep}
            icon={
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/>
              </svg>
            }
          />
          <DataTypeCard
            label="Readiness"
            summary={info.readiness}
            icon={
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z"/>
              </svg>
            }
          />
          <DataTypeCard
            label="Activity"
            summary={info.activity}
            icon={
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 12h3l3-8 4 16 3-10 2 4h3"/>
              </svg>
            }
          />
          <DataTypeCard
            label="Stress"
            summary={info.stress}
            icon={
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 22C6.477 22 2 17.523 2 12S6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z"/>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3"/>
              </svg>
            }
          />
        </div>
      ) : !error ? (
        <div className="flex items-center gap-3 py-6">
          <svg className="w-5 h-5 animate-spin shrink-0" style={{ color: "var(--ll-primary)" }} fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
          </svg>
          <p className="text-sm" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-on-surface-variant)" }}>
            Loading Oura data stats…
          </p>
        </div>
      ) : null}

      {/* Sync action card */}
      <div
        className="rounded-3xl overflow-hidden"
        style={{ background: "var(--ll-surface-container-lowest)", border: "1px solid var(--ll-outline-variant)", boxShadow: "0 2px 4px rgba(0,0,0,0.04), 0 12px 32px rgba(83,99,70,0.08)" }}
      >
        <div style={{ height: 3, background: "linear-gradient(90deg, rgba(83,99,70,0.2), var(--ll-primary), rgba(83,99,70,0.2))" }} />
        <div className="px-5 py-5">
          <div className="flex items-center gap-2 mb-2">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--ll-primary)" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
            </svg>
            <h2 className="text-base font-bold" style={{ fontFamily: "Manrope, sans-serif", color: "var(--ll-on-surface)" }}>
              Sync Last 30 Days
            </h2>
          </div>
          <p className="text-sm mb-4 leading-relaxed" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-on-surface-variant)" }}>
            Fetches all four data types from Oura for the past 30 days and upserts into the local database. Use this to fill gaps before running AI analysis.
          </p>

          {syncResult && (
            <div className="rounded-2xl px-4 py-3 mb-4 text-sm"
              style={{ background: "rgba(83,99,70,0.08)", border: "1px solid rgba(83,99,70,0.2)", fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-primary)" }}>
              ✓ {syncResult}
            </div>
          )}

          <button
            type="button"
            onClick={handleSync30Days}
            disabled={syncing || refreshing}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 rounded-full font-semibold text-sm transition-opacity hover:opacity-80 disabled:opacity-40 min-h-[44px]"
            style={{ background: "var(--ll-primary)", color: "var(--ll-on-primary)", fontFamily: "Plus Jakarta Sans, sans-serif" }}
          >
            {syncing ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                </svg>
                Syncing…
              </>
            ) : (
              <>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
                </svg>
                Sync Last 30 Days
              </>
            )}
          </button>
        </div>
      </div>

    </div>
  );
}
