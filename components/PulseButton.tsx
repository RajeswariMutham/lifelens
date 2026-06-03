"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useVoiceRecording, RECORDING_ERROR_MESSAGES } from "@/hooks/useVoiceRecording";

const STORAGE_KEY = "lifelens_pending_journal";

export default function PulseButton() {
  const router = useRouter();

  // Accumulated final transcript segments
  const transcriptRef = useRef("");

  // Tracks the previous isRecording value to detect transitions
  const prevRecordingRef = useRef(false);

  // Set to true only when the user explicitly clicks "Stop" —
  // prevents error-triggered isRecording→false from also navigating.
  const userStoppedRef = useRef(false);

  const [elapsed, setElapsed] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const { isSupported, isRecording, interimText, error, start, stop, clearError } =
    useVoiceRecording((segment) => {
      transcriptRef.current = transcriptRef.current
        ? `${transcriptRef.current} ${segment}`
        : segment;
    });

  // Navigate to /reflections ONLY when the user explicitly stopped recording
  useEffect(() => {
    const wasRecording = prevRecordingRef.current;
    prevRecordingRef.current = isRecording;

    if (wasRecording && !isRecording && userStoppedRef.current) {
      userStoppedRef.current = false;
      const transcript = transcriptRef.current.trim();
      if (transcript) {
        localStorage.setItem(STORAGE_KEY, transcript);
      }
      router.push("/reflections");
    }
  }, [isRecording, router]);

  // Elapsed timer while recording
  useEffect(() => {
    if (isRecording) {
      setElapsed(0);
      timerRef.current = setInterval(() => setElapsed((s) => s + 1), 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRecording]);

  function fmt(s: number) {
    const m = Math.floor(s / 60).toString().padStart(2, "0");
    const sec = (s % 60).toString().padStart(2, "0");
    return `${m}:${sec}`;
  }

  function handleClick() {
    if (isRecording) {
      // Mark that the user explicitly stopped — navigation should follow
      userStoppedRef.current = true;
      stop();
    } else {
      transcriptRef.current = "";
      userStoppedRef.current = false;
      clearError();
      start();
    }
  }

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Main mic / stop button */}
      <div className="relative">
        <button
          type="button"
          onClick={handleClick}
          disabled={!isSupported}
          aria-label={isRecording ? "Stop recording and open reflection" : "Start voice recording"}
          className={[
            "relative w-44 h-44 rounded-full flex items-center justify-center",
            "transition-transform duration-300 active:scale-90 cursor-pointer",
            "disabled:opacity-40 disabled:cursor-not-allowed",
            isRecording ? "bg-red-500" : "pulse-glow atmospheric-shadow",
          ].join(" ")}
          style={isRecording ? undefined : { background: "var(--ll-primary)" }}
        >
          {isRecording ? (
            <svg width="40" height="40" viewBox="0 0 24 24" fill="white">
              <rect x="6" y="6" width="12" height="12" rx="2" />
            </svg>
          ) : (
            <svg
              width="52" height="52"
              viewBox="0 0 24 24"
              fill="white" stroke="white" strokeWidth={0.4}
            >
              <path d="M12 1a4 4 0 00-4 4v7a4 4 0 008 0V5a4 4 0 00-4-4z" />
              <path fill="none" strokeWidth={2} strokeLinecap="round"
                d="M19 10v2a7 7 0 01-14 0v-2M12 19v4M8 23h8" />
            </svg>
          )}
        </button>

        {/* Label pill */}
        <div
          className="absolute -bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap px-5 py-1.5 rounded-full select-none pointer-events-none"
          style={{
            background: isRecording ? "rgba(239,68,68,0.15)" : "var(--ll-primary-container)",
            color: isRecording ? "#dc2626" : "var(--ll-on-primary-container)",
            fontFamily: "Plus Jakarta Sans, sans-serif",
            fontSize: "11px",
            fontWeight: 700,
            letterSpacing: "0.1em",
          }}
        >
          {isRecording ? `● REC ${fmt(elapsed)}` : "START PULSE"}
        </div>
      </div>

      {/* Live interim transcript */}
      {isRecording && interimText && (
        <div
          className="max-w-xs text-center rounded-2xl px-4 py-2 text-sm italic mt-2"
          style={{
            background: "var(--ll-surface-container)",
            color: "var(--ll-on-surface-variant)",
            border: "1px solid var(--ll-outline-variant)",
          }}
        >
          {interimText}
        </div>
      )}

      {/* Browser not supported */}
      {!isSupported && (
        <p
          className="text-xs text-center max-w-xs mt-2"
          style={{ color: "var(--ll-outline)" }}
        >
          Voice input is not supported in this browser.
          <br />
          Use the form on the Reflect page to type your entry.
        </p>
      )}

      {/* Recording error */}
      {error && (
        <div
          className="max-w-xs rounded-2xl px-4 py-3 text-sm text-center mt-1"
          style={{
            background: "var(--ll-error-container)",
            color: "var(--ll-on-error-container)",
          }}
        >
          {RECORDING_ERROR_MESSAGES[error]}
        </div>
      )}
    </div>
  );
}
