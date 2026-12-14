import type { CalorieDb, SaveAiReportInput } from './types';
import { DEFAULT_BMR, resolveBmrForDate, summarizeDay } from '@/domain/calories';
import { getMonthDateStrings } from '@/domain/dates';
import { sortEntries } from '@/domain/meals';
import type {
  BackupPayload,
  BmrRecord,
  DayLog,
  FoodEntry,
  SavedAiReport,
} from '@/domain/types';

const STORAGE_KEY = 'calorie_note_web_db_v1';

interface WebDbState {
  nextId: number;
  settings: Record<string, string>;
  bmrHistory: BmrRecord[];
  dayLogs: Record<string, DayLog>;
  foodEntries: FoodEntry[];
  aiReports: SavedAiReport[];
}

function createInitialState(): WebDbState {
  return {
    nextId: 1,
    settings: {},
    bmrHistory: [
      {
        id: 1,
        effectiveDate: '2020-01-01',
        bmr: DEFAULT_BMR,
        createdAt: new Date().toISOString(),
      },
    ],
    dayLogs: {},
    foodEntries: [],
    aiReports: [],
  };
}

let state: WebDbState = createInitialState();
let loaded = false;

function persist() {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    // ignore storage quota error
  }
}

function ensureLoaded() {
  if (loaded) return;
  loaded = true;
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as WebDbState;
        if (parsed && Array.isArray(parsed.foodEntries)) {
          state = parsed;
          if (!state.bmrHistory || state.bmrHistory.length === 0) {
            state.bmrHistory = createInitialState().bmrHistory;
          }
        }
      }
    }
  } catch {
    state = createInitialState();
  }
}

export const db: CalorieDb = {
  async init() {
    ensureLoaded();
  },

  async getAllSettings() {
    ensureLoaded();
    return { ...state.settings };
  },

  async setSetting(key, value) {
    ensureLoaded();
    state.settings[key] = value;
    persist();
  },

  async setSettingsBatch(record) {
    ensureLoaded();
    Object.assign(state.settings, record);
    persist();
  },

  async getBmrHistory() {
    ensureLoaded();
    return [...state.bmrHistory].sort((a, b) =>
      b.effectiveDate.localeCompare(a.effectiveDate)
    );
  },

  async getBmrForDate(date) {
    ensureLoaded();
    return resolveBmrForDate(state.bmrHistory, date, DEFAULT_BMR);
  },

  async setBmrEffective(effectiveDate, bmr) {
    ensureLoaded();
    const safeBmr = Math.max(500, Math.min(5000, Math.round(bmr)));
    const nowIso = new Date().toISOString();
    const idx = state.bmrHistory.findIndex((b) => b.effectiveDate === effectiveDate);
    if (idx >= 0) {
      state.bmrHistory[idx] = {
        ...state.bmrHistory[idx],
        bmr: safeBmr,
        createdAt: nowIso,
      };
      persist();
      return state.bmrHistory[idx];
    }
    const created: BmrRecord = {
      id: ++state.nextId,
      effectiveDate,
      bmr: safeBmr,
      createdAt: nowIso,
    };
    state.bmrHistory.push(created);
    persist();
    return created;
  },

  async getDayLog(date) {
    ensureLoaded();
    return state.dayLogs[date] ?? null;
  },

  async setDayActivity(date, activityKcal) {
    ensureLoaded();
    const existing = state.dayLogs[date];
    const val = activityKcal === null ? null : Math.max(0, Math.round(activityKcal));
    const log: DayLog = {
      date,
      activityKcal: val,
      hideDiff: existing?.hideDiff ?? false,
      updatedAt: new Date().toISOString(),
    };
    state.dayLogs[date] = log;
    persist();
    return log;
  },

  async setDayHideDiff(date, hideDiff) {
    ensureLoaded();
    const existing = state.dayLogs[date];
    const log: DayLog = {
      date,
      activityKcal: existing?.activityKcal ?? null,
      hideDiff,
      updatedAt: new Date().toISOString(),
    };
    state.dayLogs[date] = log;
    persist();
    return log;
  },

  async getFoodEntriesByDate(date) {
    ensureLoaded();
    return sortEntries(state.foodEntries.filter((e) => e.date === date));
  },

  async getFoodEntryById(id) {
    ensureLoaded();
    return state.foodEntries.find((e) => e.id === id) ?? null;
  },

  async getFoodEntriesInRange(startDate, endDate) {
    ensureLoaded();
    return state.foodEntries
      .filter((e) => e.date >= startDate && e.date <= endDate)
      .sort((a, b) => a.date.localeCompare(b.date) || a.eatenAt.localeCompare(b.eatenAt));
  },

  async createFoodEntry(input) {
    ensureLoaded();
    const nowIso = new Date().toISOString();
    const entry: FoodEntry = {
      id: ++state.nextId,
      date: input.date,
      mealType: input.mealType,
      eatenAt: input.eatenAt,
      name: input.name.trim() || '未命名餐食',
      kcal: Math.max(0, Math.round(input.kcal)),
      note: input.note ?? null,
      photoUri: input.photoUri ?? null,
      source: input.source ?? 'manual',
      aiKcal: input.aiKcal ?? null,
      aiRaw: input.aiRaw ?? null,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    state.foodEntries.push(entry);
    persist();
    return entry;
  },

  async updateFoodEntry(id, patch) {
    ensureLoaded();
    const idx = state.foodEntries.findIndex((e) => e.id === id);
    if (idx < 0) return null;
    const prev = state.foodEntries[idx];
    const updated: FoodEntry = {
      ...prev,
      ...patch,
      name: (patch.name ?? prev.name).trim() || '未命名餐食',
      kcal: Math.max(0, Math.round(patch.kcal ?? prev.kcal)),
      updatedAt: new Date().toISOString(),
    };
    state.foodEntries[idx] = updated;
    persist();
    return updated;
  },

  async deleteFoodEntry(id) {
    ensureLoaded();
    state.foodEntries = state.foodEntries.filter((e) => e.id !== id);
    persist();
  },

  async getDaySummary(date) {
    ensureLoaded();
    const entries = await this.getFoodEntriesByDate(date);
    const bmr = resolveBmrForDate(state.bmrHistory, date, DEFAULT_BMR);
    const log = state.dayLogs[date];
    return summarizeDay(
      date,
      entries,
      bmr,
      log?.activityKcal ?? null,
      Boolean(log?.hideDiff)
    );
  },

  async getRangeDaySummaries(dates) {
    ensureLoaded();
    return dates.map((date) => {
      const entries = state.foodEntries.filter((e) => e.date === date);
      const bmr = resolveBmrForDate(state.bmrHistory, date, DEFAULT_BMR);
      const log = state.dayLogs[date];
      return summarizeDay(
        date,
        entries,
        bmr,
        log?.activityKcal ?? null,
        Boolean(log?.hideDiff)
      );
    });
  },

  async getMonthDaySummaries(yyyyMM) {
    return this.getRangeDaySummaries(getMonthDateStrings(yyyyMM));
  },

  async getRecordedDaysCount() {
    ensureLoaded();
    const set = new Set<string>();
    for (const e of state.foodEntries) set.add(e.date);
    for (const l of Object.values(state.dayLogs)) {
      if (l.activityKcal !== null) set.add(l.date);
    }
    return set.size;
  },

  async getLatestAiReport(rangeType) {
    ensureLoaded();
    const found = state.aiReports
      .filter((r) => r.rangeType === rangeType)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return found[0] ?? null;
  },

  async saveAiReport(input: SaveAiReportInput) {
    ensureLoaded();
    const saved: SavedAiReport = {
      id: ++state.nextId,
      rangeType: input.rangeType,
      startDate: input.startDate,
      endDate: input.endDate,
      score: Math.round(input.score),
      content: input.content,
      createdAt: new Date().toISOString(),
    };
    state.aiReports.push(saved);
    persist();
    return saved;
  },

  async exportBackup() {
    ensureLoaded();
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      settings: { ...state.settings },
      bmrHistory: [...state.bmrHistory],
      dayLogs: Object.values(state.dayLogs),
      foodEntries: [...state.foodEntries],
      aiReports: [...state.aiReports],
    };
  },

  async importBackup(payload: BackupPayload) {
    ensureLoaded();
    if (!payload || payload.version !== 1) {
      throw new Error('不支持的备份文件格式或版本号');
    }
    const dayLogs: Record<string, DayLog> = {};
    for (const l of payload.dayLogs ?? []) {
      dayLogs[l.date] = l;
    }
    const maxId = Math.max(
      1,
      ...(payload.foodEntries ?? []).map((e) => e.id),
      ...(payload.bmrHistory ?? []).map((b) => b.id),
      ...(payload.aiReports ?? []).map((r) => r.id)
    );
    state = {
      nextId: maxId + 1,
      settings: { ...(payload.settings ?? {}) },
      bmrHistory:
        payload.bmrHistory && payload.bmrHistory.length > 0
          ? [...payload.bmrHistory]
          : createInitialState().bmrHistory,
      dayLogs,
      foodEntries: [...(payload.foodEntries ?? [])],
      aiReports: [...(payload.aiReports ?? [])],
    };
    persist();
  },

  async clearAllRecords() {
    ensureLoaded();
    state.foodEntries = [];
    state.dayLogs = {};
    state.aiReports = [];
    persist();
  },
};
