export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export type EntrySource = 'manual' | 'ai' | 'ai_edited';

export interface FoodEntry {
  id: number;
  date: string; // YYYY-MM-DD (local)
  mealType: MealType;
  eatenAt: string; // HH:mm
  name: string;
  kcal: number;
  note?: string | null;
  photoUri?: string | null;
  source: EntrySource;
  aiKcal?: number | null;
  aiRaw?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NewFoodEntryInput {
  date: string;
  mealType: MealType;
  eatenAt: string;
  name: string;
  kcal: number;
  note?: string | null;
  photoUri?: string | null;
  source?: EntrySource;
  aiKcal?: number | null;
  aiRaw?: string | null;
}

export interface DayLog {
  date: string; // YYYY-MM-DD
  activityKcal: number | null; // TDEE incremental active burn; null = not entered yet
  hideDiff?: boolean; // hide daily calorie diff in calendar & summaries when burn is uncertain
  updatedAt: string;
}

export interface BmrRecord {
  id: number;
  effectiveDate: string; // YYYY-MM-DD
  bmr: number;
  createdAt: string;
}

export interface DaySummary {
  date: string;
  intake: number;
  bmr: number;
  activity: number | null;
  burn: number;
  diff: number | null; // intake - burn; null if empty OR hideDiff is true
  rawDiff: number | null; // underlying intake - burn even when hidden
  hideDiff: boolean;
  activityMissing: boolean;
  entryCount: number;
}

export interface MonthSummary {
  month: string; // YYYY-MM
  totalDiff: number;
  avgDiff: number;
  onTargetDays: number;
  recordedDays: number;
  hiddenDays: number;
}

export interface AiScanItem {
  name: string;
  kcal: number;
  portion?: string;
}

export interface AiFoodScanResult {
  dishName: string;
  items: AiScanItem[];
  totalKcal: number;
  confidence: 'high' | 'medium' | 'low';
  note?: string;
}

export interface AiAdviceItem {
  type: 'good' | 'warn' | 'tip';
  title: string;
  content: string;
}

export interface AiReportContent {
  score: number;
  summary?: string;
  items: AiAdviceItem[];
}

export interface SavedAiReport {
  id: number;
  rangeType: 'week' | 'month';
  startDate: string;
  endDate: string;
  score: number;
  content: AiReportContent;
  createdAt: string;
}

export interface BackupPayload {
  version: 1;
  exportedAt: string;
  settings: Record<string, string>;
  bmrHistory: BmrRecord[];
  dayLogs: DayLog[];
  foodEntries: FoodEntry[];
  aiReports: SavedAiReport[];
}
