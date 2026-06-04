export interface MorningCoachMessage {
  id: string;
  date: string;
  sleepScore: number | null;
  readinessScore: number | null;
  activityScore: number | null;
  stressMinutes: number | null;
  recoveryMinutes: number | null;
  message: string | null;
  energyForecast: string | null;
  recommendedFocus: string | null;
  suggestedActions: string[];
  status: string;
  createdAt: string;
}

export interface MorningCoachSettings {
  id: string;
  enabled: boolean;
  preferredWakeTime: string | null;
  reminderTime: string;
  bedtimeGoal: string | null;
  notificationChannel: string;
}

export interface SaveMorningCoachSettingsPayload {
  enabled: boolean;
  preferredWakeTime?: string | null;
  reminderTime: string;
  bedtimeGoal?: string | null;
  notificationChannel: string;
}
