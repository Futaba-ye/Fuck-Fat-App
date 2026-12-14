import type { BmrRecord, DaySummary, MonthSummary } from './types';

export const DEFAULT_BMR = 1450;

/**
 * Resolves the BMR in effect on a specific date using the effective-date history table.
 * Picks the most recent record with effectiveDate <= date.
 * Modifying BMR on today only adds/updates today's effectiveDate, so past days stay unchanged!
 */
export function resolveBmrForDate(
  history: Pick<BmrRecord, 'effectiveDate' | 'bmr'>[],
  date: string,
  fallback: number = DEFAULT_BMR
): number {
  if (history.length === 0) return fallback;
  const sorted = [...history].sort((a, b) =>
    a.effectiveDate.localeCompare(b.effectiveDate)
  );
  let matched: number | null = null;
  for (const item of sorted) {
    if (item.effectiveDate <= date) {
      matched = item.bmr;
    } else {
      break;
    }
  }
  return matched ?? sorted[0].bmr;
}

/**
 * Summarizes a single day's calorie balance:
 *   burn = bmr + (activity ?? 0)
 *   rawDiff = intake - burn (null when nothing is logged on this date)
 *   diff = hideDiff ? null : rawDiff
 */
export function summarizeDay(
  date: string,
  entries: { kcal: number }[],
  bmr: number,
  activity: number | null,
  hideDiff: boolean = false
): DaySummary {
  const intake = entries.reduce((sum, e) => sum + Math.max(0, Math.round(e.kcal)), 0);
  const safeActivity = activity === null ? null : Math.max(0, Math.round(activity));
  const burn = Math.max(0, Math.round(bmr)) + (safeActivity ?? 0);
  const hasRecords = entries.length > 0 || safeActivity !== null;
  const rawDiff = hasRecords ? intake - burn : null;

  return {
    date,
    intake,
    bmr: Math.max(0, Math.round(bmr)),
    activity: safeActivity,
    burn,
    diff: hideDiff ? null : rawDiff,
    rawDiff,
    hideDiff,
    activityMissing: safeActivity === null,
    entryCount: entries.length,
  };
}

/**
 * Target check: dailyTarget is typically negative (e.g., -400 kcal).
 * On target when diff <= dailyTarget (larger or equal deficit).
 */
export function isOnTarget(diff: number | null, dailyTarget: number): boolean {
  return diff !== null && diff <= dailyTarget;
}

/**
 * Computes monthly totals strictly over visible recorded days (diff !== null && !hideDiff).
 */
export function summarizeMonth(
  month: string,
  daySummaries: DaySummary[],
  dailyTarget: number
): MonthSummary {
  const recorded = daySummaries.filter((d) => d.diff !== null && !d.hideDiff);
  const hiddenDays = daySummaries.filter((d) => d.hideDiff).length;
  const recordedDays = recorded.length;
  const totalDiff = recorded.reduce((sum, d) => sum + (d.diff ?? 0), 0);
  const avgDiff = recordedDays > 0 ? Math.round(totalDiff / recordedDays) : 0;
  const onTargetDays = recorded.filter((d) => isOnTarget(d.diff, dailyTarget)).length;

  return {
    month,
    totalDiff,
    avgDiff,
    onTargetDays,
    recordedDays,
    hiddenDays,
  };
}
