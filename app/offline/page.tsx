"use client";

import { useState } from "react";

export default function OfflinePage() {
  const [retrying, setRetrying] = useState(false);

  function handleRetry() {
    setRetrying(true);
    // Small delay so the spinner is visible, then reload
    setTimeout(() => window.location.replace("/dashboard"), 800);
  }

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-6 text-center py-20 min-h-screen"
      style={{ background: "var(--ll-background)" }}>

      {/* Icon */}
      <div className="w-20 h-20 rounded-3xl flex items-center justify-center mb-6"
        style={{ background: "rgba(83,99,70,0.10)", border: "1px solid rgba(83,99,70,0.18)" }}>
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none">
          <path
            d="M1 1l22 22M16.72 11.06A10.94 10.94 0 0119 12.55M5 12.55a10.94 10.94 0 015.17-2.39M10.71 5.05A16 16 0 0122.56 9M1.42 9a15.91 15.91 0 014.7-2.88M8.53 16.11a6 6 0 006.95 0M12 20h.01"
            stroke="var(--ll-outline)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* Heading */}
      <h1
        className="font-extrabold mb-3"
        style={{ fontFamily: "Manrope, sans-serif", fontSize: "clamp(22px,5vw,28px)", color: "var(--ll-on-surface)", letterSpacing: "-0.02em" }}
      >
        LifeLens is offline.
      </h1>

      {/* Body */}
      <p
        className="text-base leading-relaxed mb-8 max-w-xs"
        style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-on-surface-variant)" }}
      >
        Please reconnect to continue using LifeLens. Your data is safe and will sync when you&apos;re back online.
      </p>

      {/* Retry button */}
      <button
        type="button"
        onClick={handleRetry}
        disabled={retrying}
        className="touch-target flex items-center gap-2 px-7 py-3 rounded-full font-semibold text-sm transition-opacity hover:opacity-80 disabled:opacity-50"
        style={{ background: "var(--ll-primary)", color: "var(--ll-on-primary)", fontFamily: "Plus Jakarta Sans, sans-serif" }}
      >
        {retrying ? (
          <>
            <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
            </svg>
            Connecting…
          </>
        ) : (
          <>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
            </svg>
            Try again
          </>
        )}
      </button>

      {/* Note */}
      <p className="text-xs mt-6" style={{ fontFamily: "Plus Jakarta Sans, sans-serif", color: "var(--ll-outline)" }}>
        Your reflections and health data are not stored offline.
      </p>
    </div>
  );
}
