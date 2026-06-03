export interface DailyIntelligenceRecord {
  id: string;
  date: string;
  summary: string;
  moodLevel: number;
  energyLevel: number;
  stressLevel: number;
  keyInsights: string[];
  sleepScore: number | null;
  readinessScore: number | null;
  activityScore: number | null;
  createdAt: string;
  updatedAt: string;
}
