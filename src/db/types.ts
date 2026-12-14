import type {
  AiReportContent,
  BackupPayload,
  BmrRecord,
  DayLog,
  DaySummary,
  FoodEntry,
  NewFoodEntryInput,
  SavedAiReport,
} from '@/domain/types';

export interface SaveAiReportInput {
  rangeType: 'week' | 'month';
  startDate: string;
  endDate: string;
  score: number;
  content: AiReportContent;
}

export interface CalorieDb {
  init(): Promise<void>;

  getAllSettings(): Promise<Record<string, string>>;
  setSetting(key: string, value: string): Promise<void>;
  setSettingsBatch(record: Record<string, string>): Promise<void>;

  getBmrHistory(): Promise<BmrRecord[]>;
  getBmrForDate(date: string): Promise<number>;
  setBmrEffective(effectiveDate: string, bmr: number): Promise<BmrRecord>;

  getDayLog(date: string): Promise<DayLog | null>;
  setDayActivity(date: string, activityKcal: number | null): Promise<DayLog>;
  setDayHideDiff(date: string, hideDiff: boolean): Promise<DayLog>;

  getFoodEntriesByDate(date: string): Promise<FoodEntry[]>;
  getFoodEntryById(id: number): Promise<FoodEntry | null>;
  getFoodEntriesInRange(startDate: string, endDate: string): Promise<FoodEntry[]>;
  createFoodEntry(input: NewFoodEntryInput): Promise<FoodEntry>;
  updateFoodEntry(id: number, patch: Partial<NewFoodEntryInput>): Promise<FoodEntry | null>;
  deleteFoodEntry(id: number): Promise<void>;

  getDaySummary(date: string): Promise<DaySummary>;
  getMonthDaySummaries(yyyyMM: string): Promise<DaySummary[]>;
  getRangeDaySummaries(dates: string[]): Promise<DaySummary[]>;
  getRecordedDaysCount(): Promise<number>;

  getLatestAiReport(rangeType: 'week' | 'month'): Promise<SavedAiReport | null>;
  saveAiReport(input: SaveAiReportInput): Promise<SavedAiReport>;

  exportBackup(): Promise<BackupPayload>;
  importBackup(payload: BackupPayload): Promise<void>;
  clearAllRecords(): Promise<void>;
}
