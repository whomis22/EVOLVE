import type { Slug } from 'react-native-body-highlighter';

import { MUSCLE_TILES } from '@/components/muscle-grid';
import { exerciseById, LIBRARY, type Difficulty, type Exercise } from '@/data/exercises';
import { templateById } from '@/data/programs';
import { toPlanExercise } from '@/lib/routines';
import type { AppState, PlanExercise } from '@/store/types';

export type WorkoutKind = 'day' | 'routine' | 'template';

/**
 * Which workout a key points to. Keys are shared with the workout session screen:
 * a weekday number ("1"), a saved routine ("r:<id>") or an Explore workout ("w:<id>").
 */
export function resolveWorkout(key: string | undefined, state: AppState, ids?: string) {
  if (!key) return null;
  if (key.startsWith('r:')) {
    const r = state.routines.find((x) => x.id === key.slice(2));
    return r ? { kind: 'routine' as const, id: r.id, name: r.name, exercises: r.exercises } : null;
  }
  if (key.startsWith('w:')) {
    const t = templateById(key.slice(2));
    if (!t) return null;
    // A refreshed Explore workout passes its swapped list along.
    const list = ids ? ids.split(',').filter((x) => exerciseById(x)) : t.exerciseIds;
    return { kind: 'template' as const, id: t.id, name: t.name, exercises: list.map(toPlanExercise) };
  }
  const d = Number(key);
  const plan = Number.isInteger(d) ? state.plans[d] : undefined;
  return plan ? { kind: 'day' as const, id: String(d), name: plan.name, exercises: plan.exercises } : null;
}

const list = (ex: PlanExercise[]) => ex.map((pe) => exerciseById(pe.exerciseId)).filter((e): e is Exercise => !!e);

/** Free Exercise DB muscle names, most worked first. */
function topMuscles(ex: PlanExercise[]) {
  const score = new Map<string, number>();
  for (const e of list(ex)) {
    for (const m of e.primary ?? []) score.set(m, (score.get(m) ?? 0) + 2);
    for (const m of e.secondary ?? []) score.set(m, (score.get(m) ?? 0) + 1);
  }
  return [...score.entries()].sort((a, b) => b[1] - a[1]).map(([m]) => m);
}

/** Muscle groups (as on the muscle grid) this workout trains, most worked first. */
export function targetTiles(ex: PlanExercise[]) {
  const primary = new Map<string, number>();
  for (const e of list(ex)) {
    for (const t of MUSCLE_TILES) if (e.primary?.some((m) => t.muscles.includes(m))) primary.set(t.key, (primary.get(t.key) ?? 0) + 1);
  }
  return MUSCLE_TILES.filter((t) => primary.has(t.key)).sort((a, b) => primary.get(b.key)! - primary.get(a.key)!);
}

export function targetSlugs(ex: PlanExercise[]): Slug[] {
  return [...new Set(targetTiles(ex).flatMap((t) => t.slugs))];
}

const isCardio = (e: Exercise) => e.muscle === 'Cardio' || e.category === 'cardio' || e.category === 'plyometrics';

const LEVEL_ORDER: Difficulty[] = ['Beginner', 'Intermediate', 'Advanced'];

/** Facts for the line under the title: minutes, focus, level, equipment. */
export function workoutFacts(ex: PlanExercise[]) {
  const es = list(ex);
  const minutes = Math.max(5, Math.round(es.reduce((s, e, i) => s + e.minutes * ((ex[i]?.sets ?? 3) / 3), 0)) + 5);
  const tiles = targetTiles(ex).slice(0, 2).map((t) => t.label);
  const groups = [...new Set(es.map((e) => e.muscle))];
  const focus = tiles.length ? tiles.join(' & ') : groups.slice(0, 2).join(' & ');
  const level = LEVEL_ORDER[Math.max(0, ...es.map((e) => LEVEL_ORDER.indexOf(e.difficulty)))] ?? 'Beginner';
  const gear = [...new Set(es.map((e) => e.equipment.toLowerCase()))];
  const equipment = gear.every((g) => g.includes('body') || g === 'none') ? 'No equipment' : gear.length > 2 ? 'Gym equipment' : gear.map((g) => g[0].toUpperCase() + g.slice(1)).join(', ');
  return { minutes, focus, level, equipment };
}

const STRETCHES = LIBRARY.filter((e) => e.category === 'stretching' && e.dbId);

/**
 * Two easy stretches for the muscles this workout uses most. Always the same two
 * for the same workout, so the overview and the session agree.
 */
export function warmupFor(ex: PlanExercise[]): Exercise[] {
  const muscles = topMuscles(ex);
  const out: Exercise[] = [];
  for (const m of muscles) {
    const hit = STRETCHES.find((s) => s.primary?.includes(m) && !out.includes(s) && s.difficulty === 'Beginner') ?? STRETCHES.find((s) => s.primary?.includes(m) && !out.includes(s));
    if (hit) out.push(hit);
    if (out.length === 2) break;
  }
  for (const s of STRETCHES) {
    if (out.length >= 2) break;
    if (!out.includes(s) && s.difficulty === 'Beginner') out.push(s);
  }
  return out;
}

/** Split the main exercises into blocks of three. */
export function blocks<T>(items: T[], size = 3): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

/**
 * Swap every exercise for a different one that works the same main muscle, at the
 * same level or easier. Sets stay the same; reps follow the new exercise.
 */
export function refreshExercises(ex: PlanExercise[]): PlanExercise[] {
  const used = new Set(ex.map((x) => x.exerciseId));
  return ex.map((pe) => {
    const e = exerciseById(pe.exerciseId);
    if (!e) return pe;
    const main = e.primary?.[0];
    const level = LEVEL_ORDER.indexOf(e.difficulty);
    const pool = LIBRARY.filter(
      (c) =>
        !used.has(c.id) &&
        c.dbId &&
        c.category !== 'stretching' &&
        isCardio(c) === isCardio(e) &&
        (main ? c.primary?.[0] === main : c.muscle === e.muscle) &&
        LEVEL_ORDER.indexOf(c.difficulty) <= Math.max(level, 1),
    );
    if (!pool.length) return pe;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    used.add(pick.id);
    return { exerciseId: pick.id, sets: pe.sets, reps: pick.defaultReps, weightKg: 0 };
  });
}

/** "3 sets × 10 reps", or seconds for holds and cardio. */
export function doseLabel(e: Exercise, pe: { sets: number; reps: number }) {
  const secs = e.muscle === 'Cardio' || e.category === 'stretching' || e.id === 'plank' || e.id === 'jump-rope';
  return `${pe.sets} ${pe.sets === 1 ? 'set' : 'sets'} × ${pe.reps}${secs ? 's' : ' reps'}`;
}
