import {
  DEFAULT_BMR,
  isOnTarget,
  resolveBmrForDate,
  summarizeDay,
  summarizeMonth,
} from '@/domain/calories';

describe('resolveBmrForDate (BMR effective-date history)', () => {
  const history = [
    { effectiveDate: '2026-01-01', bmr: 1500 },
    { effectiveDate: '2026-12-10', bmr: 1450 },
    { effectiveDate: '2026-12-14', bmr: 1400 },
  ];

  it('uses old BMR for dates before a BMR update (past records unaffected)', () => {
    expect(resolveBmrForDate(history, '2026-12-09')).toBe(1500);
    expect(resolveBmrForDate(history, '2026-12-10')).toBe(1450);
    expect(resolveBmrForDate(history, '2026-12-13')).toBe(1450);
  });

  it('uses new BMR starting on its effective date and after', () => {
    expect(resolveBmrForDate(history, '2026-12-14')).toBe(1400);
    expect(resolveBmrForDate(history, '2026-12-20')).toBe(1400);
  });

  it('falls back to earliest record for dates older than all history', () => {
    expect(resolveBmrForDate(history, '2025-05-01')).toBe(1500);
  });

  it('uses fallback when history is empty', () => {
    expect(resolveBmrForDate([], '2026-12-14')).toBe(DEFAULT_BMR);
  });
});

describe('summarizeDay & summarizeMonth', () => {
  it('calculates diff = intake - (bmr + activity)', () => {
    const summary = summarizeDay(
      '2026-12-14',
      [{ kcal: 380 }, { kcal: 110 }, { kcal: 620 }, { kcal: 130 }, { kcal: 380 }],
      1450,
      600
    );
    expect(summary.intake).toBe(1620);
    expect(summary.burn).toBe(2050);
    expect(summary.diff).toBe(-430);
    expect(summary.activityMissing).toBe(false);
    expect(isOnTarget(summary.diff, -400)).toBe(true);
  });

  it('treats missing activity as 0 with activityMissing = true when food is logged', () => {
    const summary = summarizeDay('2026-12-14', [{ kcal: 1200 }], 1450, null);
    expect(summary.burn).toBe(1450);
    expect(summary.diff).toBe(-250);
    expect(summary.activityMissing).toBe(true);
    expect(isOnTarget(summary.diff, -400)).toBe(false);
  });

  it('returns diff = null for completely empty days', () => {
    const empty = summarizeDay('2026-12-15', [], 1450, null);
    expect(empty.diff).toBeNull();
    expect(isOnTarget(empty.diff, -400)).toBe(false);
  });

  it('only counts visible recorded days in monthly totals and excludes hidden uncertain days', () => {
    const days = [
      summarizeDay('2026-12-01', [{ kcal: 1500 }], 1450, 550, false), // -500 (on target)
      summarizeDay('2026-12-02', [{ kcal: 2100 }], 1450, 450, false), // +200 (surplus)
      summarizeDay('2026-12-03', [], 1450, null, false), // empty (ignored)
      summarizeDay('2026-12-04', [{ kcal: 1800 }], 1450, null, true), // hidden uncertain day (excluded!)
    ];
    expect(days[3].hideDiff).toBe(true);
    expect(days[3].diff).toBeNull();
    expect(days[3].rawDiff).toBe(350);

    const month = summarizeMonth('2026-12', days, -400);
    expect(month.recordedDays).toBe(2);
    expect(month.hiddenDays).toBe(1);
    expect(month.totalDiff).toBe(-300);
    expect(month.avgDiff).toBe(-150);
    expect(month.onTargetDays).toBe(1);
  });
});
