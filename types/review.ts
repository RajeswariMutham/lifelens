export interface ThirtyDayAverages {
  sleepScore: number | null;
  readinessScore: number | null;
  activityScore: number | null;
  inactiveTimeMinutes: number | null;
  stressMinutes: number | null;
  recoveryMinutes: number | null;
  moodLevel: number | null;
  energyLevel: number | null;
  stressLevel: number | null;
  daysWithSleepData: number;
  daysWithActivityData: number;
  daysWithStressData: number;
  daysWithReflections: number;
}

export interface DailyDataPoint {
  date: string;
  sleepScore: number | null;
  readinessScore: number | null;
  activityScore: number | null;
  inactiveTimeMinutes: number | null;
  stressMinutes: number | null;
  recoveryMinutes: number | null;
  moodLevel: number | null;
  energyLevel: number | null;
  stressLevel: number | null;
  reflectionSummary: string | null;
}

export interface ThirtyDayReviewResponse {
  startDate: string;
  endDate: string;
  averages: ThirtyDayAverages;
  dailyData: DailyDataPoint[];
}

export interface ThirtyDaySummaryResponse {
  summary: string;
  energyPatterns: string[];
  sleepPatterns: string[];
  stressPatterns: string[];
  recoveryPatterns: string[];
  activityPatterns: string[];
  suggestedFocusAreas: string[];
  generatedAt: string | null;
}

export interface SupportingDate {
  date: string;
  reason: string;
}

export interface AskLifeLensResponse {
  answer: string;
  supportingDates: SupportingDate[];
  patterns: string[];
  recommendations: string[];
}
