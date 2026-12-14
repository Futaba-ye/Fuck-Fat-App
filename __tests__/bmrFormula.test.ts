import { calculateBmr } from '@/domain/bmrFormula';

describe('calculateBmr (scientific BMR formulas)', () => {
  it('computes Mifflin-St Jeor and Harris-Benedict for female without body fat %', () => {
    // 10*60 + 6.25*165 - 5*25 - 161 = 600 + 1031.25 - 125 - 161 = 1345.25 -> 1345
    const res = calculateBmr({
      gender: 'female',
      age: 25,
      heightCm: 165,
      weightKg: 60,
    });
    expect(res).not.toBeNull();
    expect(res!.mifflin).toBe(1345);
    expect(res!.katch).toBeNull();
    expect(res!.recommended).toBe(1345);
    expect(res!.recommendedFormula).toContain('Mifflin');
  });

  it('computes Mifflin-St Jeor for male', () => {
    // 10*75 + 6.25*178 - 5*28 + 5 = 750 + 1112.5 - 140 + 5 = 1727.5 -> 1728
    const res = calculateBmr({
      gender: 'male',
      age: 28,
      heightCm: 178,
      weightKg: 75,
    });
    expect(res).not.toBeNull();
    expect(res!.mifflin).toBe(1728);
    expect(res!.recommended).toBe(1728);
  });

  it('upgrades to Katch-McArdle when valid body fat % is provided', () => {
    // leanMass = 70 * (1 - 0.20) = 56; 370 + 21.6 * 56 = 370 + 1209.6 = 1580
    const res = calculateBmr({
      gender: 'male',
      age: 26,
      heightCm: 175,
      weightKg: 70,
      bodyFatPct: 20,
    });
    expect(res).not.toBeNull();
    expect(res!.katch).toBe(1580);
    expect(res!.recommended).toBe(1580);
    expect(res!.recommendedFormula).toContain('Katch-McArdle');
  });

  it('returns null for out-of-range inputs', () => {
    expect(calculateBmr({ gender: 'female', age: 3, heightCm: 165, weightKg: 55 })).toBeNull();
    expect(calculateBmr({ gender: 'male', age: 25, heightCm: 50, weightKg: 70 })).toBeNull();
  });
});
