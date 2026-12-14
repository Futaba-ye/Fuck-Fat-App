import * as SQLite from 'expo-sqlite';
import { DB_NAME, DB_VERSION, MIGRATION_V1_SQL, MIGRATION_V2_SQL } from './schema';
import type { CalorieDb, SaveAiReportInput } from './types';
import { DEFAULT_BMR, resolveBmrForDate, summarizeDay } from '@/domain/calories';
import { getMonthDateStrings } from '@/domain/dates';
import { sortEntries } from '@/domain/meals';
import type {
  AiReportContent,
  BackupPayload,
  BmrRecord,
  DayLog,
  EntrySource,
  FoodEntry,
  MealType,
  NewFoodEntryInput,
  SavedAiReport,
} from '@/domain/types';

interface RawFoodRow {
  id: number;
  date: string;
  meal_type: string;
  eaten_at: string;
  name: string;
  kcal: number;
  note: string | null;
  photo_uri: string | null;
  source: string;
  ai_kcal: number | null;
  ai_raw: string | null;
  created_at: string;
  updated_at: string;
}

interface RawBmrRow {
  id: number;
  effective_date: string;
  bmr: number;
  created_at: string;
}

interface RawDayLogRow {
  date: string;
  activity_kcal: number | null;
  hide_diff?: number | null;
  updated_at: string;
}

interface RawAiReportRow {
  id: number;
  range_type: string;
  start_date: string;
  end_date: string;
  score: number;
  content: string;
  created_at: string;
}

function mapFoodRow(row: RawFoodRow): FoodEntry {
  return {
    id: row.id,
    date: row.date,
    mealType: row.meal_type as MealType,
    eatenAt: row.eaten_at,
    name: row.name,
    kcal: row.kcal,
    note: row.note,
    photoUri: row.photo_uri,
    source: row.source as EntrySource,
    aiKcal: row.ai_kcal,
    aiRaw: row.ai_raw,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapBmrRow(row: RawBmrRow): BmrRecord {
  return {
    id: row.id,
    effectiveDate: row.effective_date,
    bmr: row.bmr,
    createdAt: row.created_at,
  };
}

function mapDayLogRow(row: RawDayLogRow): DayLog {
  return {
    date: row.date,
    activityKcal: row.activity_kcal,
    hideDiff: Boolean(row.hide_diff),
    updatedAt: row.updated_at,
  };
}

function mapAiReportRow(row: RawAiReportRow): SavedAiReport {
  let content: AiReportContent = { score: row.score, items: [] };
  try {
    content = JSON.parse(row.content) as AiReportContent;
  } catch {
    // keep default
  }
  return {
    id: row.id,
    rangeType: row.range_type as 'week' | 'month',
    startDate: row.start_date,
    endDate: row.end_date,
    score: row.score,
    content,
    createdAt: row.created_at,
  };
}

let sqliteDb: SQLite.SQLiteDatabase | null = null;
let initPromise: Promise<void> | null = null;

async function getSqlite(): Promise<SQLite.SQLiteDatabase> {
  if (!sqliteDb) {
    await db.init();
  }
  return sqliteDb!;
}

export const db: CalorieDb = {
  async init() {
    if (initPromise) return initPromise;
    initPromise = (async () => {
      const conn = await SQLite.openDatabaseAsync(DB_NAME);
      const verRow = await conn.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
      const currentVer = verRow?.user_version ?? 0;

      if (currentVer === 0) {
        await conn.execAsync(MIGRATION_V1_SQL);
        await conn.execAsync(`PRAGMA user_version = ${DB_VERSION};`);
      } else if (currentVer < 2) {
        try {
          await conn.execAsync(MIGRATION_V2_SQL);
        } catch {
          // column may already exist
        }
        await conn.execAsync(`PRAGMA user_version = ${DB_VERSION};`);
      }

      // Ensure at least one baseline BMR record exists
      const bmrCount = await conn.getFirstAsync<{ cnt: number }>(
        'SELECT COUNT(*) as cnt FROM bmr_history'
      );
      if (!bmrCount || bmrCount.cnt === 0) {
        const nowIso = new Date().toISOString();
        await conn.runAsync(
          'INSERT OR IGNORE INTO bmr_history (effective_date, bmr, created_at) VALUES (?, ?, ?)',
          '2020-01-01',
          DEFAULT_BMR,
          nowIso
        );
      }

      sqliteDb = conn;
    })();
    return initPromise;
  },

  async getAllSettings() {
    const conn = await getSqlite();
    const rows = await conn.getAllAsync<{ key: string; value: string }>(
      'SELECT key, value FROM settings'
    );
    const out: Record<string, string> = {};
    for (const r of rows) out[r.key] = r.value;
    return out;
  },

  async setSetting(key, value) {
    const conn = await getSqlite();
    await conn.runAsync(
      'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
      key,
      value
    );
  },

  async setSettingsBatch(record) {
    const conn = await getSqlite();
    await conn.withTransactionAsync(async () => {
      for (const [k, v] of Object.entries(record)) {
        await conn.runAsync(
          'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
          k,
          v
        );
      }
    });
  },

  async getBmrHistory() {
    const conn = await getSqlite();
    const rows = await conn.getAllAsync<RawBmrRow>(
      'SELECT id, effective_date, bmr, created_at FROM bmr_history ORDER BY effective_date DESC'
    );
    return rows.map(mapBmrRow);
  },

  async getBmrForDate(date) {
    const history = await this.getBmrHistory();
    return resolveBmrForDate(history, date, DEFAULT_BMR);
  },

  async setBmrEffective(effectiveDate, bmr) {
    const conn = await getSqlite();
    const safeBmr = Math.max(500, Math.min(5000, Math.round(bmr)));
    const nowIso = new Date().toISOString();
    await conn.runAsync(
      `INSERT INTO bmr_history (effective_date, bmr, created_at) VALUES (?, ?, ?)
       ON CONFLICT(effective_date) DO UPDATE SET bmr = excluded.bmr, created_at = excluded.created_at`,
      effectiveDate,
      safeBmr,
      nowIso
    );
    const row = await conn.getFirstAsync<RawBmrRow>(
      'SELECT id, effective_date, bmr, created_at FROM bmr_history WHERE effective_date = ?',
      effectiveDate
    );
    return mapBmrRow(row!);
  },

  async getDayLog(date) {
    const conn = await getSqlite();
    const row = await conn.getFirstAsync<RawDayLogRow>(
      'SELECT date, activity_kcal, hide_diff, updated_at FROM day_logs WHERE date = ?',
      date
    );
    return row ? mapDayLogRow(row) : null;
  },

  async setDayActivity(date, activityKcal) {
    const conn = await getSqlite();
    const existing = await this.getDayLog(date);
    const nowIso = new Date().toISOString();
    const val = activityKcal === null ? null : Math.max(0, Math.round(activityKcal));
    const hideInt = existing?.hideDiff ? 1 : 0;
    await conn.runAsync(
      `INSERT INTO day_logs (date, activity_kcal, hide_diff, updated_at) VALUES (?, ?, ?, ?)
       ON CONFLICT(date) DO UPDATE SET activity_kcal = excluded.activity_kcal, updated_at = excluded.updated_at`,
      date,
      val,
      hideInt,
      nowIso
    );
    return { date, activityKcal: val, hideDiff: Boolean(hideInt), updatedAt: nowIso };
  },

  async setDayHideDiff(date, hideDiff) {
    const conn = await getSqlite();
    const existing = await this.getDayLog(date);
    const nowIso = new Date().toISOString();
    const hideInt = hideDiff ? 1 : 0;
    const activityVal = existing?.activityKcal ?? null;
    await conn.runAsync(
      `INSERT INTO day_logs (date, activity_kcal, hide_diff, updated_at) VALUES (?, ?, ?, ?)
       ON CONFLICT(date) DO UPDATE SET hide_diff = excluded.hide_diff, updated_at = excluded.updated_at`,
      date,
      activityVal,
      hideInt,
      nowIso
    );
    return { date, activityKcal: activityVal, hideDiff, updatedAt: nowIso };
  },

  async getFoodEntriesByDate(date) {
    const conn = await getSqlite();
    const rows = await conn.getAllAsync<RawFoodRow>(
      'SELECT * FROM food_entries WHERE date = ? ORDER BY eaten_at ASC, id ASC',
      date
    );
    return sortEntries(rows.map(mapFoodRow));
  },

  async getFoodEntryById(id) {
    const conn = await getSqlite();
    const row = await conn.getFirstAsync<RawFoodRow>(
      'SELECT * FROM food_entries WHERE id = ?',
      id
    );
    return row ? mapFoodRow(row) : null;
  },

  async getFoodEntriesInRange(startDate, endDate) {
    const conn = await getSqlite();
    const rows = await conn.getAllAsync<RawFoodRow>(
      'SELECT * FROM food_entries WHERE date >= ? AND date <= ? ORDER BY date ASC, eaten_at ASC, id ASC',
      startDate,
      endDate
    );
    return rows.map(mapFoodRow);
  },

  async createFoodEntry(input) {
    const conn = await getSqlite();
    const nowIso = new Date().toISOString();
    const result = await conn.runAsync(
      `INSERT INTO food_entries
        (date, meal_type, eaten_at, name, kcal, note, photo_uri, source, ai_kcal, ai_raw, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      input.date,
      input.mealType,
      input.eatenAt,
      input.name.trim() || '未命名餐食',
      Math.max(0, Math.round(input.kcal)),
      input.note ?? null,
      input.photoUri ?? null,
      input.source ?? 'manual',
      input.aiKcal ?? null,
      input.aiRaw ?? null,
      nowIso,
      nowIso
    );
    const created = await this.getFoodEntryById(result.lastInsertRowId);
    return created!;
  },

  async updateFoodEntry(id, patch) {
    const existing = await this.getFoodEntryById(id);
    if (!existing) return null;
    const conn = await getSqlite();
    const nowIso = new Date().toISOString();
    const next: NewFoodEntryInput = {
      date: patch.date ?? existing.date,
      mealType: patch.mealType ?? existing.mealType,
      eatenAt: patch.eatenAt ?? existing.eatenAt,
      name: (patch.name ?? existing.name).trim() || '未命名餐食',
      kcal: Math.max(0, Math.round(patch.kcal ?? existing.kcal)),
      note: patch.note !== undefined ? patch.note : existing.note,
      photoUri: patch.photoUri !== undefined ? patch.photoUri : existing.photoUri,
      source: patch.source ?? existing.source,
      aiKcal: patch.aiKcal !== undefined ? patch.aiKcal : existing.aiKcal,
      aiRaw: patch.aiRaw !== undefined ? patch.aiRaw : existing.aiRaw,
    };

    await conn.runAsync(
      `UPDATE food_entries
       SET date=?, meal_type=?, eaten_at=?, name=?, kcal=?, note=?, photo_uri=?, source=?, ai_kcal=?, ai_raw=?, updated_at=?
       WHERE id=?`,
      next.date,
      next.mealType,
      next.eatenAt,
      next.name,
      next.kcal,
      next.note ?? null,
      next.photoUri ?? null,
      next.source ?? 'manual',
      next.aiKcal ?? null,
      next.aiRaw ?? null,
      nowIso,
      id
    );
    return this.getFoodEntryById(id);
  },

  async deleteFoodEntry(id) {
    const conn = await getSqlite();
    await conn.runAsync('DELETE FROM food_entries WHERE id = ?', id);
  },

  async getDaySummary(date) {
    const [entries, bmr, dayLog] = await Promise.all([
      this.getFoodEntriesByDate(date),
      this.getBmrForDate(date),
      this.getDayLog(date),
    ]);
    return summarizeDay(
      date,
      entries,
      bmr,
      dayLog?.activityKcal ?? null,
      Boolean(dayLog?.hideDiff)
    );
  },

  async getRangeDaySummaries(dates) {
    if (dates.length === 0) return [];
    const sortedDates = [...dates].sort();
    const start = sortedDates[0];
    const end = sortedDates[sortedDates.length - 1];
    const conn = await getSqlite();

    const [bmrHistory, entries, dayLogs] = await Promise.all([
      this.getBmrHistory(),
      this.getFoodEntriesInRange(start, end),
      conn.getAllAsync<RawDayLogRow>(
        'SELECT date, activity_kcal, hide_diff, updated_at FROM day_logs WHERE date >= ? AND date <= ?',
        start,
        end
      ),
    ]);

    const entriesByDate = new Map<string, FoodEntry[]>();
    for (const e of entries) {
      const list = entriesByDate.get(e.date);
      if (list) list.push(e);
      else entriesByDate.set(e.date, [e]);
    }
    const logByDate = new Map<string, RawDayLogRow>();
    for (const l of dayLogs) logByDate.set(l.date, l);

    return dates.map((date) => {
      const bmr = resolveBmrForDate(bmrHistory, date, DEFAULT_BMR);
      const dayEntries = entriesByDate.get(date) ?? [];
      const row = logByDate.get(date);
      const activity = row ? row.activity_kcal : null;
      const hideDiff = Boolean(row?.hide_diff);
      return summarizeDay(date, dayEntries, bmr, activity, hideDiff);
    });
  },

  async getMonthDaySummaries(yyyyMM) {
    return this.getRangeDaySummaries(getMonthDateStrings(yyyyMM));
  },

  async getRecordedDaysCount() {
    const conn = await getSqlite();
    const row = await conn.getFirstAsync<{ cnt: number }>(
      `SELECT COUNT(*) as cnt FROM (
         SELECT date FROM food_entries
         UNION
         SELECT date FROM day_logs WHERE activity_kcal IS NOT NULL
       )`
    );
    return row?.cnt ?? 0;
  },

  async getLatestAiReport(rangeType) {
    const conn = await getSqlite();
    const row = await conn.getFirstAsync<RawAiReportRow>(
      'SELECT * FROM ai_reports WHERE range_type = ? ORDER BY created_at DESC, id DESC LIMIT 1',
      rangeType
    );
    return row ? mapAiReportRow(row) : null;
  },

  async saveAiReport(input: SaveAiReportInput) {
    const conn = await getSqlite();
    const nowIso = new Date().toISOString();
    const res = await conn.runAsync(
      `INSERT INTO ai_reports (range_type, start_date, end_date, score, content, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      input.rangeType,
      input.startDate,
      input.endDate,
      Math.round(input.score),
      JSON.stringify(input.content),
      nowIso
    );
    return {
      id: res.lastInsertRowId,
      rangeType: input.rangeType,
      startDate: input.startDate,
      endDate: input.endDate,
      score: Math.round(input.score),
      content: input.content,
      createdAt: nowIso,
    };
  },

  async exportBackup() {
    const conn = await getSqlite();
    const [settings, bmrHistory, rawLogs, rawEntries, rawReports] = await Promise.all([
      this.getAllSettings(),
      this.getBmrHistory(),
      conn.getAllAsync<RawDayLogRow>('SELECT * FROM day_logs ORDER BY date ASC'),
      conn.getAllAsync<RawFoodRow>('SELECT * FROM food_entries ORDER BY date ASC, eaten_at ASC'),
      conn.getAllAsync<RawAiReportRow>('SELECT * FROM ai_reports ORDER BY created_at DESC LIMIT 30'),
    ]);

    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      settings,
      bmrHistory,
      dayLogs: rawLogs.map(mapDayLogRow),
      foodEntries: rawEntries.map(mapFoodRow),
      aiReports: rawReports.map(mapAiReportRow),
    };
  },

  async importBackup(payload: BackupPayload) {
    if (!payload || payload.version !== 1) {
      throw new Error('不支持的备份文件格式或版本号');
    }
    const conn = await getSqlite();
    await conn.withTransactionAsync(async () => {
      await conn.execAsync('DELETE FROM food_entries; DELETE FROM day_logs; DELETE FROM bmr_history; DELETE FROM ai_reports; DELETE FROM settings;');

      for (const [k, v] of Object.entries(payload.settings ?? {})) {
        await conn.runAsync('INSERT INTO settings (key, value) VALUES (?, ?)', k, String(v));
      }

      const bmrList = payload.bmrHistory ?? [];
      if (bmrList.length === 0) {
        await conn.runAsync(
          'INSERT INTO bmr_history (effective_date, bmr, created_at) VALUES (?, ?, ?)',
          '2020-01-01',
          DEFAULT_BMR,
          new Date().toISOString()
        );
      } else {
        for (const b of bmrList) {
          await conn.runAsync(
            'INSERT OR REPLACE INTO bmr_history (effective_date, bmr, created_at) VALUES (?, ?, ?)',
            b.effectiveDate,
            b.bmr,
            b.createdAt || new Date().toISOString()
          );
        }
      }

      for (const l of payload.dayLogs ?? []) {
        await conn.runAsync(
          'INSERT OR REPLACE INTO day_logs (date, activity_kcal, hide_diff, updated_at) VALUES (?, ?, ?, ?)',
          l.date,
          l.activityKcal ?? null,
          l.hideDiff ? 1 : 0,
          l.updatedAt || new Date().toISOString()
        );
      }

      for (const e of payload.foodEntries ?? []) {
        await conn.runAsync(
          `INSERT INTO food_entries
            (date, meal_type, eaten_at, name, kcal, note, photo_uri, source, ai_kcal, ai_raw, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          e.date,
          e.mealType,
          e.eatenAt,
          e.name,
          e.kcal,
          e.note ?? null,
          e.photoUri ?? null,
          e.source ?? 'manual',
          e.aiKcal ?? null,
          e.aiRaw ?? null,
          e.createdAt || new Date().toISOString(),
          e.updatedAt || new Date().toISOString()
        );
      }

      for (const r of payload.aiReports ?? []) {
        await conn.runAsync(
          `INSERT INTO ai_reports (range_type, start_date, end_date, score, content, created_at)
           VALUES (?, ?, ?, ?, ?, ?)`,
          r.rangeType,
          r.startDate,
          r.endDate,
          r.score,
          JSON.stringify(r.content),
          r.createdAt || new Date().toISOString()
        );
      }
    });
  },

  async clearAllRecords() {
    const conn = await getSqlite();
    await conn.withTransactionAsync(async () => {
      await conn.execAsync('DELETE FROM food_entries; DELETE FROM day_logs; DELETE FROM ai_reports;');
    });
  },
};
