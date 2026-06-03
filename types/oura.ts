export interface OuraStatusResponse {
  connected: boolean;
  connectedAt: string | null;
  lastSyncedAt: string | null;
}

export interface OuraDailyMetrics {
  // Sleep
  sleepScore: number | null;
  totalSleepSeconds: number | null;
  remSleepSeconds: number | null;
  deepSleepSeconds: number | null;
  lightSleepSeconds: number | null;
  sleepEfficiency: number | null;
  averageHrv: number | null;
  lowestHeartRate: number | null;
  averageHeartRate: number | null;
  // Readiness
  readinessScore: number | null;
  temperatureDeviation: number | null;
  hrvBalanceScore: number | null;
  // Activity
  activityScore: number | null;
  activeCalories: number | null;
  steps: number | null;
  equivalentWalkingDistance: number | null;
  highActivitySeconds: number | null;
  sedentarySeconds: number | null;
  inactiveTimeMinutes: number | null;
  sedentaryTimeMinutes: number | null;
  // Stress
  highStressMinutes: number | null;
  recoveryMinutes: number | null;
  stressDaySummary: string | null;
  // Metadata
  lastSyncedAt: string | null;
}

export interface OuraSyncResult {
  message: string;
  lastSyncedAt: string | null;
  metrics: OuraDailyMetrics | null;
}
