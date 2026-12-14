import type { Gender } from '@/stores/settingsStore';

export interface BmrCalcInput {
  gender: Gender;
  age: number;
  heightCm: number;
  weightKg: number;
  bodyFatPct?: number | null;
}

export interface BmrCalcResult {
  mifflin: number;
  harris: number;
  katch: number | null;
  recommended: number;
  recommendedFormula: 'Mifflin-St Jeor（临床推荐）' | 'Katch-McArdle（含体脂率推荐）';
  formulaExpression: string;
}

export function calculateBmr(input: BmrCalcInput): BmrCalcResult | null {
  const { gender, age, heightCm, weightKg, bodyFatPct } = input;
  if (
    !Number.isFinite(age) ||
    !Number.isFinite(heightCm) ||
    !Number.isFinite(weightKg) ||
    age < 10 ||
    age > 110 ||
    heightCm < 100 ||
    heightCm > 240 ||
    weightKg < 25 ||
    weightKg > 260
  ) {
    return null;
  }

  const mifflinRaw =
    gender === 'male'
      ? 10 * weightKg + 6.25 * heightCm - 5 * age + 5
      : 10 * weightKg + 6.25 * heightCm - 5 * age - 161;

  const harrisRaw =
    gender === 'male'
      ? 13.397 * weightKg + 4.799 * heightCm - 5.677 * age + 88.362
      : 9.247 * weightKg + 3.098 * heightCm - 4.33 * age + 447.593;

  const mifflin = Math.max(600, Math.round(mifflinRaw));
  const harris = Math.max(600, Math.round(harrisRaw));

  let katch: number | null = null;
  if (
    bodyFatPct !== null &&
    bodyFatPct !== undefined &&
    Number.isFinite(bodyFatPct) &&
    bodyFatPct >= 5 &&
    bodyFatPct <= 60
  ) {
    const leanMass = weightKg * (1 - bodyFatPct / 100);
    katch = Math.max(600, Math.round(370 + 21.6 * leanMass));
  }

  if (katch !== null) {
    return {
      mifflin,
      harris,
      katch,
      recommended: katch,
      recommendedFormula: 'Katch-McArdle（含体脂率推荐）',
      formulaExpression: `370 + 21.6 × [${weightKg} × (1 - ${bodyFatPct}%)]`,
    };
  }

  return {
    mifflin,
    harris,
    katch: null,
    recommended: mifflin,
    recommendedFormula: 'Mifflin-St Jeor（临床推荐）',
    formulaExpression:
      gender === 'male'
        ? `10×${weightKg} + 6.25×${heightCm} - 5×${age} + 5`
        : `10×${weightKg} + 6.25×${heightCm} - 5×${age} - 161`,
  };
}
