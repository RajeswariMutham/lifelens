"use client";

import {
  RECORDING_ERROR_MESSAGES,
  useVoiceRecording,
} from "@/hooks/useVoiceRecording";

interface VoiceRecorderProps {
  onTranscript: (text: string) => void;
}

function MicIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.8}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z"
      />
    </svg>
  );
}

function StopIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24">
      <rect x="6" y="6" width="12" height="12" rx="2" />
    </svg>
  );
}

export default function VoiceRecorder({ onTranscript }: VoiceRecorderProps) {
  const { isSupported, isRecording, interimText, error, start, stop, clearError } =
    useVoiceRecording(onTranscript);

  // --- Unsupported browser ---
  if (!isSupported) {
    return (
      <div className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2.5 text-xs text-amber-800">
        <svg
          className="w-4 h-4 mt-0.5 shrink-0 text-amber-500"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
        <span>
          Voice input is not supported in this browser. Please type your
          reflection.
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        {/* Start / Stop button */}
        {isRecording ? (
          <button
            type="button"
            onClick={stop}
            className="inline-flex items-center gap-2 rounded-lg bg-red-500 hover:bg-red-600 active:bg-red-700 px-3 py-2 text-xs font-semibold text-white shadow-sm transition-colors"
            aria-label="Stop recording"
          >
            <StopIcon className="w-3.5 h-3.5" />
            Stop Recording
          </button>
        ) : (
          <button
            type="button"
            onClick={() => { clearError(); start(); }}
            className="inline-flex items-center gap-2 rounded-lg bg-white border border-slate-300 hover:border-indigo-400 hover:bg-indigo-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:text-indigo-700 shadow-sm transition-colors"
            aria-label="Start voice recording"
          >
            <MicIcon className="w-3.5 h-3.5" />
            Start Recording
          </button>
        )}

        {/* Listening indicator */}
        {isRecording && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500" />
            </span>
            Listening…
          </span>
        )}
      </div>

      {/* Live interim transcript preview */}
      {isRecording && interimText && (
        <div className="rounded-md bg-indigo-50 border border-indigo-100 px-3 py-2 text-xs text-indigo-700 italic">
          {interimText}
        </div>
      )}

      {/* Error message */}
      {error && (
        <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 px-3 py-2.5 text-xs text-red-700">
          <svg
            className="w-4 h-4 mt-0.5 shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <span>{RECORDING_ERROR_MESSAGES[error]}</span>
        </div>
      )}
    </div>
  );
}
