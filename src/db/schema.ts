export const DB_NAME = 'calorie-note.db';
export const DB_VERSION = 2;

export const MIGRATION_V1_SQL = `
PRAGMA journal_mode = WAL;

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS bmr_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  effective_date TEXT NOT NULL UNIQUE,
  bmr INTEGER NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS day_logs (
  date TEXT PRIMARY KEY NOT NULL,
  activity_kcal INTEGER,
  hide_diff INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS food_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,
  meal_type TEXT NOT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'snack')),
  eaten_at TEXT NOT NULL,
  name TEXT NOT NULL,
  kcal INTEGER NOT NULL,
  note TEXT,
  photo_uri TEXT,
  source TEXT NOT NULL DEFAULT 'manual',
  ai_kcal INTEGER,
  ai_raw TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_food_entries_date ON food_entries(date, eaten_at);

CREATE TABLE IF NOT EXISTS ai_reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  range_type TEXT NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  score INTEGER NOT NULL,
  content TEXT NOT NULL,
  created_at TEXT NOT NULL
);
`;

export const MIGRATION_V2_SQL = `
ALTER TABLE day_logs ADD COLUMN hide_diff INTEGER NOT NULL DEFAULT 0;
`;
