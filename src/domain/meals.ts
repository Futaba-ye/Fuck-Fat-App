import type { FoodEntry, MealType } from './types';
import type { TagTone } from '@/components/MealTag';

export interface MealMeta {
  type: MealType;
  label: string;
  order: number;
  tagTone: TagTone;
  periodLabel: string;
}

export const MEAL_LIST: MealMeta[] = [
  { type: 'breakfast', label: '早餐', order: 0, tagTone: 'primary', periodLabel: '早餐时段' },
  { type: 'lunch', label: '午餐', order: 1, tagTone: 'primary', periodLabel: '午餐时段' },
  { type: 'dinner', label: '晚餐', order: 2, tagTone: 'primary', periodLabel: '晚餐时段' },
  { type: 'snack', label: '加餐', order: 3, tagTone: 'soft', periodLabel: '加餐时段' },
];

export const MEAL_META: Record<MealType, MealMeta> = {
  breakfast: MEAL_LIST[0],
  lunch: MEAL_LIST[1],
  dinner: MEAL_LIST[2],
  snack: MEAL_LIST[3],
};

function timeToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return 12 * 60;
  return h * 60 + m;
}

/**
 * Sorts food entries chronologically by eatenAt (HH:mm), so snacks naturally
 * interleave between breakfast, lunch, and dinner in exact eating order.
 */
export function sortEntries<T extends Pick<FoodEntry, 'eatenAt' | 'mealType' | 'id'>>(
  entries: T[]
): T[] {
  return [...entries].sort((a, b) => {
    const diff = timeToMinutes(a.eatenAt) - timeToMinutes(b.eatenAt);
    if (diff !== 0) return diff;
    const orderDiff = MEAL_META[a.mealType].order - MEAL_META[b.mealType].order;
    if (orderDiff !== 0) return orderDiff;
    return a.id - b.id;
  });
}

export function defaultMealByTime(now: Date = new Date()): MealType {
  const h = now.getHours();
  if (h >= 5 && h < 10) return 'breakfast';
  if (h >= 10 && h < 14) return 'lunch';
  if (h >= 17 && h < 21) return 'dinner';
  return 'snack';
}

export function defaultTimeForMeal(meal: MealType, now: Date = new Date()): string {
  if (meal === 'breakfast') return '08:00';
  if (meal === 'lunch') return '12:00';
  if (meal === 'dinner') return '18:30';
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function normalizeTimeInput(raw: string, fallback = '12:00'): string {
  const trimmed = raw.trim().replace('：', ':');
  const m = /^(\d{1,2}):(\d{1,2})$/.exec(trimmed);
  if (!m) return fallback;
  const hh = Math.min(23, Math.max(0, Number(m[1])));
  const mm = Math.min(59, Math.max(0, Number(m[2])));
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}
