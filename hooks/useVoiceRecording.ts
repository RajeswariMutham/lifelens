"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// ---------------------------------------------------------------------------
// Minimal Web Speech API type declarations (not in TypeScript's default lib)
// ---------------------------------------------------------------------------
interface SpeechRecognitionResultItem {
  readonly transcript: string;
  readonly confidence: number;
}

interface SpeechRecognitionResult {
  readonly isFinal: boolean;
  readonly length: number;
  item(index: number): SpeechRecognitionResultItem;
  [index: number]: SpeechRecognitionResultItem;
}

interface SpeechRecognitionResultList {
  readonly length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionEvent extends Event {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvent extends Event {
  readonly error: string;
  readonly message: string;
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognition;
    webkitSpeechRecognition?: new () => SpeechRecognition;
  }
}

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------
export type RecordingError =
  | "not-allowed"
  | "service-not-allowed"
  | "no-speech"
  | "audio-capture"
  | "network"
  | "aborted"
  | "unknown";

export const RECORDING_ERROR_MESSAGES: Record<RecordingError, string> = {
  "not-allowed":
    "Microphone access was denied. Click the camera/lock icon in your browser's address bar and allow microphone access, then try again.",
  "service-not-allowed":
    "Microphone access is blocked. On macOS, go to System Settings → Privacy & Security → Microphone and enable access for your browser. Then reload the page.",
  "no-speech":
    "No speech was detected. Please try speaking again.",
  "audio-capture":
    "No microphone found. Please connect a microphone and try again.",
  network:
    "Network error. Voice recognition requires an internet connection.",
  aborted:
    "Recording was stopped.",
  unknown:
    "An unexpected error occurred. Please try again.",
};

export interface UseVoiceRecordingReturn {
  isSupported: boolean;
  isRecording: boolean;
  interimText: string;
  error: RecordingError | null;
  start: () => void;
  stop: () => void;
  clearError: () => void;
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------
export function useVoiceRecording(
  onFinalTranscript: (text: string) => void
): UseVoiceRecordingReturn {
  const [isSupported, setIsSupported] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [error, setError] = useState<RecordingError | null>(null);

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  // Keep the callback in a ref so stale-closure is never an issue
  const callbackRef = useRef(onFinalTranscript);
  useEffect(() => {
    callbackRef.current = onFinalTranscript;
  }, [onFinalTranscript]);

  // Support check runs only on the client, after mount
  useEffect(() => {
    setIsSupported(
      typeof window !== "undefined" &&
        ("SpeechRecognition" in window || "webkitSpeechRecognition" in window)
    );
  }, []);

  // Abort on unmount
  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
    };
  }, []);

  const start = useCallback(() => {
    const Impl = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!Impl) return;

    setError(null);
    setInterimText("");

    const rec = new Impl();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "en-US";
    rec.maxAlternatives = 1;

    rec.onresult = (event: SpeechRecognitionEvent) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const transcript = result[0].transcript;
        if (result.isFinal) {
          callbackRef.current(transcript.trim());
        } else {
          interim += transcript;
        }
      }
      setInterimText(interim);
    };

    rec.onerror = (event: SpeechRecognitionErrorEvent) => {
      // Log the raw code so it's visible in DevTools if a new variant appears
      console.warn("[VoiceRecorder] SpeechRecognition error code:", event.error);

      const knownErrors: Record<string, RecordingError> = {
        "not-allowed": "not-allowed",
        "service-not-allowed": "service-not-allowed",
        "no-speech": "no-speech",
        "audio-capture": "audio-capture",
        network: "network",
        aborted: "aborted",
      };
      const mapped: RecordingError = knownErrors[event.error] ?? "unknown";

      // Don't surface "aborted" — that's the user intentionally stopping
      if (mapped !== "aborted") {
        setError(mapped);
      }
      setIsRecording(false);
      setInterimText("");
    };

    rec.onend = () => {
      setIsRecording(false);
      setInterimText("");
      recognitionRef.current = null;
    };

    // start() can throw synchronously (e.g. if already started, or security policy)
    try {
      rec.start();
      recognitionRef.current = rec;
      setIsRecording(true);
    } catch (err) {
      console.warn("[VoiceRecorder] rec.start() threw:", err);
      const message = err instanceof Error ? err.message.toLowerCase() : "";
      if (message.includes("not-allowed") || message.includes("permission")) {
        setError("not-allowed");
      } else if (message.includes("service")) {
        setError("service-not-allowed");
      } else {
        setError("unknown");
      }
    }
  }, []);

  const stop = useCallback(() => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setIsRecording(false);
    setInterimText("");
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return { isSupported, isRecording, interimText, error, start, stop, clearError };
}
