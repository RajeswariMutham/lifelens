export interface OuraDataSummary {
  count: number;
  earliest: string | null; // yyyy-MM-dd
  latest: string | null;   // yyyy-MM-dd
}

export interface OuraDebugInfo {
  sleep: OuraDataSummary;
  readiness: OuraDataSummary;
  activity: OuraDataSummary;
  stress: OuraDataSummary;
  lastSyncAt: string | null; // yyyy-MM-dd'T'HH:mm:ss
  connected: boolean;
}
