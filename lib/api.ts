import type {
  AnalyzeJournalResponse,
  ApiResponse,
  CreateReflectionPayload,
  DailyIntelligenceResponse,
  Reflection,
  SummaryResponse,
} from "@/types/reflection";
import type { OuraDailyMetrics, OuraStatusResponse, OuraSyncResult } from "@/types/oura";
import type { DailyIntelligenceRecord } from "@/types/intelligence";
import type {
  AskLifeLensResponse,
  ThirtyDayReviewResponse,
  ThirtyDaySummaryResponse,
} from "@/types/review";
import type { MorningCoachMessage, MorningCoachSettings, SaveMorningCoachSettingsPayload } from "@/types/morningCoach";
import type { OuraDebugInfo } from "@/types/ouraDebug";

// NEXT_PUBLIC_API_BASE_URL overrides both SSR and browser (set in .env.local for iPhone/PWA).
// Without it: SSR falls back to http://localhost:8080/api, browser uses /api (Next.js proxy).
// For iPhone on local Wi-Fi: NEXT_PUBLIC_API_BASE_URL=http://192.168.x.x:8080/api
const BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  (typeof window === "undefined" ? "http://localhost:8080/api" : "/api");

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(body?.message ?? `HTTP ${res.status}`);
  }
  const body: ApiResponse<T> = await res.json();
  return body.data;
}

export async function getReflections(): Promise<Reflection[]> {
  const res = await fetch(`${BASE_URL}/reflections`, { cache: "no-store" });
  return handleResponse<Reflection[]>(res);
}

export async function createReflection(
  payload: CreateReflectionPayload
): Promise<Reflection> {
  const res = await fetch(`${BASE_URL}/reflections`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return handleResponse<Reflection>(res);
}

export async function deleteReflection(id: string): Promise<void> {
  const res = await fetch(`${BASE_URL}/reflections/${id}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(body?.message ?? `HTTP ${res.status}`);
  }
}

export async function generateSummary(id: string): Promise<SummaryResponse> {
  const res = await fetch(`${BASE_URL}/reflections/${id}/summarize`, {
    method: "POST",
  });
  return handleResponse<SummaryResponse>(res);
}

/**
 * Pre-save daily intelligence analysis.
 * Sends the current (unsaved) journal and date to the backend.
 * The backend fetches all previously saved reflections for that date and
 * combines them with currentJournal before calling the LifeLens AI prompt.
 */
export async function analyzeJournal(
  currentJournal: string,
  date: string          // "yyyy-MM-dd"
): Promise<AnalyzeJournalResponse> {
  const res = await fetch(`${BASE_URL}/reflections/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ currentJournal, date }),
  });
  return handleResponse<AnalyzeJournalResponse>(res);
}

/**
 * Fetches the daily intelligence report for a given date.
 * The backend fetches ALL saved reflections for that date and runs AI analysis.
 * Returns null when there are no reflections for the date (204 response).
 */
/** All reflections for a specific date (yyyy-MM-dd), oldest first. */
export async function getReflectionsByDate(date: string): Promise<Reflection[]> {
  const res = await fetch(`${BASE_URL}/reflections/date/${date}`, {
    cache: "no-store",
  });
  return handleResponse<Reflection[]>(res);
}

export async function getDailyIntelligence(
  date: string   // "yyyy-MM-dd"
): Promise<DailyIntelligenceResponse | null> {
  const res = await fetch(`${BASE_URL}/reflections/daily-intelligence`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ date }),
  });
  if (res.status === 204) return null;
  return handleResponse<DailyIntelligenceResponse>(res);
}

export async function analyzeReflection(id: string): Promise<Reflection> {
  const res = await fetch(`${BASE_URL}/reflections/${id}/analyze`, {
    method: "POST",
  });
  return handleResponse<Reflection>(res);
}

// ── Oura Ring API ──────────────────────────────────────────────────────────

export async function getOuraStatus(): Promise<OuraStatusResponse> {
  const res = await fetch(`${BASE_URL}/oura/status`, { cache: "no-store" });
  return handleResponse<OuraStatusResponse>(res);
}

export async function syncOura(date: string): Promise<void> {
  const res = await fetch(`${BASE_URL}/oura/sync?date=${encodeURIComponent(date)}`, {
    method: "POST",
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(body?.message ?? `HTTP ${res.status}`);
  }
}

export async function syncOuraLatest(): Promise<OuraSyncResult> {
  const res = await fetch(`${BASE_URL}/oura/sync/latest`, { method: "POST" });
  return handleResponse<OuraSyncResult>(res);
}

export async function syncOuraRange(startDate: string, endDate: string): Promise<void> {
  const res = await fetch(`${BASE_URL}/oura/sync-range`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ startDate, endDate }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(body?.message ?? `HTTP ${res.status}`);
  }
}

export async function getOuraDailyMetrics(date: string): Promise<OuraDailyMetrics> {
  const res = await fetch(`${BASE_URL}/oura/daily?date=${encodeURIComponent(date)}`, {
    cache: "no-store",
  });
  return handleResponse<OuraDailyMetrics>(res);
}

// ── Daily Intelligence Engine ──────────────────────────────────────────────

export async function generateIntelligence(date: string): Promise<DailyIntelligenceRecord> {
  const res = await fetch(`${BASE_URL}/intelligence/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ date }),
  });
  return handleResponse<DailyIntelligenceRecord>(res);
}

export async function getIntelligence(date: string): Promise<DailyIntelligenceRecord | null> {
  const res = await fetch(`${BASE_URL}/intelligence/${encodeURIComponent(date)}`, {
    cache: "no-store",
  });
  if (res.status === 404) return null;
  return handleResponse<DailyIntelligenceRecord>(res);
}

// ── LifeLens 30-Day Review ─────────────────────────────────────────────────

export interface Oura30DaySyncResponse {
  startDate: string;
  endDate: string;
  sleepFetched: number;
  sleepSaved: number;
  readinessFetched: number;
  readinessSaved: number;
  activityFetched: number;
  activitySaved: number;
  stressFetched: number;
  stressSaved: number;
}

export async function sync30DaysOura(): Promise<Oura30DaySyncResponse> {
  const res = await fetch(`${BASE_URL}/oura/sync-30-days`, { method: "POST" });
  return handleResponse<Oura30DaySyncResponse>(res);
}

export interface FoodItem {
  name: string;
  quantity: string | null;
  estimatedCalories: number | null;
}

export interface FoodLogEntry {
  id: string;
  reflectionDate: string;
  mealTime: string | null;
  mealType: string | null;
  foodItems: FoodItem[];
  totalCalories: number | null;
  carbLevel: string | null;
  proteinLevel: string | null;
  sugarLevel: string | null;
  fatLevel: string | null;
  fiberLevel: string | null;
  healthNotes: string | null;
  missingNutrition: string[];
  nextMealRecommendation: string | null;
  createdAt: string;
}

export async function getFoodLogsToday(): Promise<FoodLogEntry[]> {
  const res = await fetch(`${BASE_URL}/food/logs/today`, { cache: "no-store" });
  return handleResponse<FoodLogEntry[]>(res);
}

export interface SaveFoodLogPayload {
  reflectionDate: string;
  mealTime?: string | null;
  mealType?: string | null;
  foodItems?: FoodItem[];
  totalCalories?: number | null;
  carbLevel?: string | null;
  proteinLevel?: string | null;
  sugarLevel?: string | null;
  healthNotes?: string | null;
  nextMealRecommendation?: string | null;
}

export async function createFoodLog(data: SaveFoodLogPayload): Promise<FoodLogEntry> {
  const res = await fetch(`${BASE_URL}/food/logs`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return handleResponse<FoodLogEntry>(res);
}

export async function updateFoodLog(id: string, data: SaveFoodLogPayload): Promise<FoodLogEntry> {
  const res = await fetch(`${BASE_URL}/food/logs/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return handleResponse<FoodLogEntry>(res);
}

export async function deleteFoodLog(id: string): Promise<void> {
  const res = await fetch(`${BASE_URL}/food/logs/${id}`, { method: "DELETE" });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(body?.message ?? `HTTP ${res.status}`);
  }
}

export async function analyzeFoodLogRow(id: string): Promise<FoodLogEntry> {
  const res = await fetch(`${BASE_URL}/food/logs/${id}/analyze`, { method: "POST" });
  return handleResponse<FoodLogEntry>(res);
}

export interface UserProfileResponse {
  personalityTraits: string[];
  habitPatterns: string[];
  energyPatterns: string[];
  stressPatterns: string[];
  growthInsights: string[];
}

export async function getUserProfile(): Promise<UserProfileResponse> {
  const res = await fetch(`${BASE_URL}/profile`, { cache: "no-store" });
  return handleResponse<UserProfileResponse>(res);
}

export async function getThirtyDayReview(): Promise<ThirtyDayReviewResponse> {
  const res = await fetch(`${BASE_URL}/lifelens/review/30-days`, { cache: "no-store" });
  return handleResponse<ThirtyDayReviewResponse>(res);
}

export async function generate30DaySummary(): Promise<ThirtyDaySummaryResponse> {
  const res = await fetch(`${BASE_URL}/lifelens/review/30-days/summary`, { method: "POST" });
  return handleResponse<ThirtyDaySummaryResponse>(res);
}

export async function askLifeLens(question: string, days = 30): Promise<AskLifeLensResponse> {
  const res = await fetch(`${BASE_URL}/lifelens/ask`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, days }),
  });
  return handleResponse<AskLifeLensResponse>(res);
}

// ── Morning Coach ──────────────────────────────────────────────────────────

export async function getMorningCoachToday(): Promise<MorningCoachMessage | null> {
  const res = await fetch(`${BASE_URL}/morning-coach/today`, { cache: "no-store" });
  return handleResponse<MorningCoachMessage | null>(res);
}

export async function generateMorningCoach(): Promise<MorningCoachMessage> {
  const res = await fetch(`${BASE_URL}/morning-coach/generate`, { method: "POST" });
  return handleResponse<MorningCoachMessage>(res);
}

export async function getMorningCoachSettings(): Promise<MorningCoachSettings> {
  const res = await fetch(`${BASE_URL}/morning-coach/settings`, { cache: "no-store" });
  return handleResponse<MorningCoachSettings>(res);
}

export async function saveMorningCoachSettings(
  payload: SaveMorningCoachSettingsPayload
): Promise<MorningCoachSettings> {
  const res = await fetch(`${BASE_URL}/morning-coach/settings`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return handleResponse<MorningCoachSettings>(res);
}

// ── Oura Debug ─────────────────────────────────────────────────────────────

export async function getOuraDebugInfo(): Promise<OuraDebugInfo> {
  const res = await fetch(`${BASE_URL}/oura/debug`, { cache: "no-store" });
  return handleResponse<OuraDebugInfo>(res);
}
