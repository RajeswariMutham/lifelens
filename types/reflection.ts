export interface Reflection {
  id: string;
  reflectionDate: string;
  journalText: string | null;
  moodLevel: number | null;
  energyLevel: number | null;
  stressLevel: number | null;

  // /summarize fields
  aiSummary?: string | null;
  aiMoodScore?: number | null;
  aiEnergyScore?: number | null;
  aiStressScore?: number | null;
  aiKeyObservations?: string[] | null;
  summarizedAt?: string | null;

  // /analyze — categorized notes
  sleepNotes?: string | null;
  healthNotes?: string | null;
  moodNotes?: string | null;
  foodNotes?: string | null;
  exerciseNotes?: string | null;
  meditationNotes?: string | null;
  workStressNotes?: string | null;
  emotionalTriggerNotes?: string | null;
  gratitudeNotes?: string | null;
  productivityNotes?: string | null;

  // /analyze — AI analysis
  aiRecommendations?: string[] | null;

  // /analyze — AI ratings (1=very poor, 5=neutral, 10=excellent)
  aiSleepRating?: number | null;
  aiMoodRating?: number | null;
  aiEnergyRating?: number | null;
  aiStressRating?: number | null;
  aiHealthRating?: number | null;
  aiProductivityRating?: number | null;
  analyzedAt?: string | null;

  createdAt: string;
  updatedAt: string;
}

export interface CreateReflectionPayload {
  reflectionDate: string;
  journalText: string;
  moodLevel: number | null;
  energyLevel: number | null;
  stressLevel: number | null;
}

export interface SummaryResponse {
  reflectionId: string;
  moodScore: number | null;
  energyScore: number | null;
  stressScore: number | null;
  summary: string;
  keyObservations: string[];
  summarizedAt: string;
}

/** Response from POST /api/reflections/analyze (pre-save, used by /reflections form) */
export interface AnalyzeJournalResponse {
  summary: string;
  moodLevel: number;
  energyLevel: number;
  stressLevel: number;
  keyInsights: string[];
}

/** Response from POST /api/reflections/daily-intelligence (all-day analysis, used by dashboard) */
export interface DailyIntelligenceResponse {
  summary: string;
  moodLevel: number;
  energyLevel: number;
  stressLevel: number;
  healthInsights: string[];
  ouraInsights: string[];
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}
