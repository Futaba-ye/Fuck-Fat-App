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

export interface ActivityLevelOption {
  id: string;
  emoji: string;
  title: string;
  desc: string;
  /** Extra multiplier above 1.0x BMR (e.g. 0.2 means TDEE = 1.2 * BMR) */
  extraFactor: number;
  estimatedKcal: number;
}

const BASE_ACTIVITY_LEVELS: Omit<ActivityLevelOption, 'estimatedKcal'>[] = [
  {
    id: 'sedentary',
    emoji: '🛋️',
    title: '几乎没运动',
    desc: '久坐办公、宅家休息，步数很少（< 4,000 步）',
    extraFactor: 0.2,
  },
  {
    id: 'light',
    emoji: '🚶',
    title: '轻度活动',
    desc: '日常通勤、散步或轻度家务（约 5,000–8,000 步）',
    extraFactor: 0.375,
  },
  {
    id: 'moderate',
    emoji: '🏃',
    title: '中度运动',
    desc: '慢跑 30–45 分钟、健身房力量训练或球类运动',
    extraFactor: 0.55,
  },
  {
    id: 'vigorous',
    emoji: '🔥',
    title: '高强度运动',
    desc: '长跑、游泳、骑行或高强度训练 1 小时以上',
    extraFactor: 0.725,
  },
  {
    id: 'extreme',
    emoji: '⚡',
    title: '极高强度',
    desc: '全天体力活动、长途徒步或一天两练',
    extraFactor: 0.9,
  },
];

/**
 * Estimates daily activity burn (TDEE - BMR) across 5 intuitive activity levels
 * based on the day's BMR, rounded to the nearest 5 kcal.
 */
export function estimateActivityLevels(bmr: number): ActivityLevelOption[] {
  const safeBmr = Number.isFinite(bmr) && bmr > 0 ? bmr : 1450;
  return BASE_ACTIVITY_LEVELS.map((lvl) => ({
    ...lvl,
    estimatedKcal: Math.max(50, Math.round((safeBmr * lvl.extraFactor) / 5) * 5),
  }));
}

