import { defaultMealByTime, normalizeTimeInput, sortEntries } from '@/domain/meals';
import type { MealType } from '@/domain/types';

describe('sortEntries (snacks interleaved chronologically)', () => {
  it('inserts snacks between breakfast, lunch, and dinner based on eatenAt', () => {
    const unsorted = [
      { id: 1, mealType: 'dinner' as MealType, eatenAt: '18:50' },
      { id: 2, mealType: 'snack' as MealType, eatenAt: '10:30' },
      { id: 3, mealType: 'breakfast' as MealType, eatenAt: '08:10' },
      { id: 4, mealType: 'snack' as MealType, eatenAt: '15:40' },
      { id: 5, mealType: 'lunch' as MealType, eatenAt: '12:25' },
    ];
    const sorted = sortEntries(unsorted);
    expect(sorted.map((e) => e.id)).toEqual([3, 2, 5, 4, 1]);
  });

  it('breaks equal-time ties by meal order then id', () => {
    const unsorted = [
      { id: 9, mealType: 'snack' as MealType, eatenAt: '12:00' },
      { id: 4, mealType: 'lunch' as MealType, eatenAt: '12:00' },
    ];
    const sorted = sortEntries(unsorted);
    expect(sorted.map((e) => e.id)).toEqual([4, 9]);
  });
});

describe('defaultMealByTime & normalizeTimeInput', () => {
  it('picks sensible meal categories by hour of day', () => {
    expect(defaultMealByTime(new Date(2026, 11, 14, 8, 0))).toBe('breakfast');
    expect(defaultMealByTime(new Date(2026, 11, 14, 12, 30))).toBe('lunch');
    expect(defaultMealByTime(new Date(2026, 11, 14, 15, 30))).toBe('snack');
    expect(defaultMealByTime(new Date(2026, 11, 14, 19, 0))).toBe('dinner');
    expect(defaultMealByTime(new Date(2026, 11, 14, 22, 30))).toBe('snack');
  });

  it('normalizes user time strings cleanly', () => {
    expect(normalizeTimeInput('9:5')).toBe('09:05');
    expect(normalizeTimeInput('12：25')).toBe('12:25');
    expect(normalizeTimeInput('bad', '08:00')).toBe('08:00');
  });
});
