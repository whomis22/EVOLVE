import { addDays, dayKey, startOfWeek } from '@/lib/dates';
import type { AppState, Reading, WorkoutLog } from './types';

export const POINTS_PER_WORKOUT = 100;
export const POINTS_PER_SET = 10;

const logDay = (l: WorkoutLog) => dayKey(new Date(l.finishedAt));

/** Consecutive days with a workout, ending today (or yesterday if not trained yet today). */
export function workoutStreak(logs: WorkoutLog[], today = new Date()): number {
  const days = new Set(logs.map(logDay));
  let cursor = days.has(dayKey(today)) ? today : addDays(today, -1);
  let n = 0;
  while (days.has(dayKey(cursor))) {
    n++;
    cursor = addDays(cursor, -1);
  }
  return n;
}

export function workoutsThisWeek(logs: WorkoutLog[], today = new Date()): number {
  const start = startOfWeek(today).getTime();
  return logs.filter((l) => new Date(l.finishedAt).getTime() >= start).length;
}

export function totalPoints(logs: WorkoutLog[]): number {
  return logs.reduce(
    (sum, l) =>
      sum +
      POINTS_PER_WORKOUT +
      POINTS_PER_SET * l.exercises.reduce((s, e) => s + e.sets.filter((x) => x.done).length, 0),
    0,
  );
}

export function sortedWeights(state: AppState): Reading[] {
  return [...state.health.weights].sort((a, b) => a.date.localeCompare(b.date));
}

/** Latest logged weight, falling back to the weight from setup. */
export function currentWeight(state: AppState): number | null {
  const w = sortedWeights(state);
  return w.length ? w[w.length - 1].value : state.profile.currentWeightKg;
}

export type Range = 'week' | 'month' | 'year';

export function rangeStart(range: Range, today = new Date()): Date {
  if (range === 'week') return addDays(today, -6);
  if (range === 'month') return addDays(today, -29);
  return addDays(today, -364);
}

export function logsInRange(logs: WorkoutLog[], range: Range, today = new Date()) {
  const start = new Date(dayKey(rangeStart(range, today))).getTime();
  return logs.filter((l) => new Date(dayKey(new Date(l.finishedAt))).getTime() >= start);
}

export function weightsInRange(state: AppState, range: Range, today = new Date()) {
  const startKey = dayKey(rangeStart(range, today));
  return sortedWeights(state).filter((w) => w.date >= startKey);
}

/** Best weight lifted per exercise: first vs latest session in range. */
export function strengthChanges(logs: WorkoutLog[]) {
  const byExercise = new Map<string, { first: number; last: number }>();
  const sorted = [...logs].sort((a, b) => a.finishedAt.localeCompare(b.finishedAt));
  for (const l of sorted) {
    for (const e of l.exercises) {
      const best = Math.max(0, ...e.sets.filter((s) => s.done).map((s) => s.weightKg));
      if (best <= 0) continue;
      const cur = byExercise.get(e.exerciseId);
      if (!cur) byExercise.set(e.exerciseId, { first: best, last: best });
      else cur.last = best;
    }
  }
  return [...byExercise.entries()]
    .map(([exerciseId, v]) => ({ exerciseId, ...v, change: v.last - v.first }))
    .filter((x) => x.first !== x.last)
    .sort((a, b) => b.change - a.change);
}

/** Rough calorie estimate for a strength session (MET ~5, by duration and body weight). */
export function estimateCalories(durationMin: number, weightKg: number | null): number {
  const kg = weightKg ?? 70;
  return Math.round((5 * 3.5 * kg * durationMin) / 200);
}
