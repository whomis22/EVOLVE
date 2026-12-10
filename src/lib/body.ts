import type { FitnessGoal } from '@/data/programs';
import type { BodyShape, Gender } from '@/store/types';

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

export function bmi(heightCm: number | null, weightKg: number | null): number | null {
  if (!heightCm || !weightKg) return null;
  const m = heightCm / 100;
  return weightKg / (m * m);
}

/** Rough body fat look from BMI. 0 = very lean, 1 = heavy. */
function fatFromBmi(value: number | null, gender: Gender): number {
  if (value == null) return gender === 'female' ? 0.4 : 0.35;
  return clamp((value - 17) / 17);
}

const GOAL_MUSCLE: Record<FitnessGoal, number> = {
  'build-muscle': 0.78,
  'gain-weight': 0.66,
  'improve-fitness': 0.56,
  'lose-fat': 0.48,
  'maintain-weight': 0.42,
};

/** Lean, toned look used for showcase figures (welcome, theme picker, muscle grid). */
export const ATHLETIC: BodyShape = { fat: 0.15, muscle: 0.62 };

export function currentShapeFrom(
  gender: Gender,
  heightCm: number | null,
  weightKg: number | null,
): BodyShape {
  return { fat: fatFromBmi(bmi(heightCm, weightKg), gender), muscle: 0.32 };
}

export function dreamShapeFrom(
  gender: Gender,
  heightCm: number | null,
  dreamWeightKg: number | null,
  goal: FitnessGoal | null,
): BodyShape {
  const muscle = goal ? GOAL_MUSCLE[goal] : 0.55;
  // More muscle at the same weight reads as leaner.
  const fat = clamp(fatFromBmi(bmi(heightCm, dreamWeightKg), gender) - (muscle - 0.32) * 0.35);
  return { fat, muscle };
}

export function nudge(shape: BodyShape, key: keyof BodyShape, delta: number): BodyShape {
  return { ...shape, [key]: clamp(shape[key] + delta) };
}
