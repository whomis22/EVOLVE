import { exercisesFor, MUSCLE_TILES } from '@/components/muscle-grid';
import { exerciseById, type Exercise } from '@/data/exercises';
import type { FitnessGoal } from '@/data/programs';
import { DAY_NAMES } from '@/lib/dates';
import type { Difficulty } from '@/data/exercises';
import type { DayPlan, Gender, PlanExercise } from '@/store/types';

export type PlanInput = {
  muscles: string[]; // muscle tile keys
  days: number[]; // weekday indexes, Monday = 0
  goal: FitnessGoal | null;
  level: Difficulty;
  gender: Gender;
  heightCm: number | null;
  currentWeightKg: number | null;
  dreamWeightKg: number | null;
  /** Bump to get different exercises from the built-in planner. */
  variant?: number;
};

export type WeekPlan = {
  summary: string;
  /** Who made it: Claude, or the built-in planner when offline. */
  source: 'ai' | 'rules';
  days: { day: number; plan: DayPlan; focus: string }[];
};

/** Candidate exercise sent to the AI planner (it may only pick from these). */
export type Candidate = { id: string; name: string; muscle: string; level: string; equipment: string };

const BUCKETS: string[][] = [
  ['chest', 'shoulders', 'triceps'],
  ['back', 'biceps', 'forearms'],
  ['glutes', 'quads', 'hamstrings', 'thighs', 'calves'],
];

const label = (key: string) => MUSCLE_TILES.find((t) => t.key === key)?.label ?? key;

/** Sets and reps for the goal. Dream weight below current counts as fat loss. */
export function prescription(input: PlanInput) {
  const losing = input.goal === 'lose-fat' || (input.currentWeightKg != null && input.dreamWeightKg != null && input.dreamWeightKg < input.currentWeightKg - 1);
  if (input.goal === 'build-muscle' || input.goal === 'gain-weight') return { sets: 4, reps: 10, finisher: false };
  if (losing) return { sets: 3, reps: 15, finisher: true };
  return { sets: 3, reps: 12, finisher: false };
}

function usable(e: Exercise, level: Difficulty) {
  // Plyometrics and cardio only come in as the fat-loss finisher, not as main lifts.
  if (e.category && !['strength', 'powerlifting'].includes(e.category)) return false;
  if (level === 'Beginner') return e.difficulty !== 'Advanced';
  return true;
}

/** Exercise options for each picked muscle, best first. */
export function candidatesFor(input: PlanInput, perMuscle = 14): Record<string, Exercise[]> {
  const out: Record<string, Exercise[]> = {};
  for (const key of input.muscles) {
    const tile = MUSCLE_TILES.find((t) => t.key === key);
    if (tile) out[key] = exercisesFor(tile).filter((e) => usable(e, input.level)).slice(0, perMuscle);
  }
  return out;
}

/** Built-in planner: works offline and is the fallback if the AI can't be reached. */
export function rulesPlan(input: PlanInput): WeekPlan {
  const days = [...input.days].sort((a, b) => a - b);
  const picked = input.muscles.filter((m) => m !== 'abs');
  const core = input.muscles.includes('abs');
  let groups = BUCKETS.map((b) => b.filter((m) => picked.includes(m))).filter((g) => g.length);
  if (!groups.length) groups = [core ? ['abs'] : ['glutes', 'quads', 'back', 'chest']];
  const n = Math.max(1, days.length);
  // Fewer days than groups: merge groups. More days: repeat groups with new exercises.
  const dayGroups: string[][] = Array.from({ length: n }, (_, j) =>
    groups.length >= n ? groups.filter((_, i) => i % n === j).flat() : groups[j % groups.length],
  );
  const pool = candidatesFor({ ...input, muscles: [...new Set([...dayGroups.flat(), ...(core ? ['abs'] : [])])] });
  const used = new Map<string, number>();
  const take = (m: string) => {
    const list = pool[m] ?? [];
    if (!list.length) return null;
    const i = used.get(m) ?? 0;
    used.set(m, i + 1);
    return list[(i + (input.variant ?? 0) * 2) % list.length];
  };
  const rx = prescription(input);
  const result = days.map((day, j) => {
    const muscles = dayGroups[j];
    const ex: PlanExercise[] = [];
    const main = core && muscles[0] !== 'abs' ? 4 : 5;
    for (let k = 0; ex.length < main && k < main * 3; k++) {
      const e = take(muscles[k % muscles.length]);
      if (e && !ex.some((x) => x.exerciseId === e.id)) ex.push({ exerciseId: e.id, sets: rx.sets, reps: rx.reps, weightKg: 0 });
    }
    if (core && muscles[0] !== 'abs') {
      const e = take('abs');
      if (e && !ex.some((x) => x.exerciseId === e.id)) ex.push({ exerciseId: e.id, sets: 3, reps: e.id === 'plank' ? 30 : 15, weightKg: 0 });
    }
    if (rx.finisher) {
      const f = exerciseById(j % 2 ? 'jump-rope' : 'burpee');
      if (f) ex.push({ exerciseId: f.id, sets: 3, reps: f.id === 'jump-rope' ? 60 : 10, weightKg: 0 });
    }
    const name = muscles.slice(0, 2).map(label).join(' & ') + (muscles.length > 2 ? ' +' : '');
    return { day, focus: muscles.map(label).join(', '), plan: { name, exercises: ex } };
  });
  const goalWord = rx.finisher ? 'burn fat and tone up' : rx.sets === 4 ? 'build muscle' : 'get fitter';
  return {
    source: 'rules',
    summary: `${n} ${n === 1 ? 'day' : 'days'} a week focused on ${input.muscles.map(label).join(', ').toLowerCase()}, set up to ${goalWord}.`,
    days: result,
  };
}

/** Where the AI planner lives. In development it is the Expo dev server itself. */
const API_BASE = process.env.EXPO_PUBLIC_API_URL ?? '';

/**
 * Ask Claude (through our server, which holds the API key) for the week. Falls
 * back to the built-in planner if the server is unreachable or answers badly.
 */
export async function makeWeekPlan(input: PlanInput): Promise<WeekPlan> {
  const pool = candidatesFor(input);
  const candidates: Candidate[] = Object.entries(pool).flatMap(([m, list]) =>
    list.map((e) => ({ id: e.id, name: e.name, muscle: label(m), level: e.difficulty, equipment: e.equipment })),
  );
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 45000);
    const res = await fetch(`${API_BASE}/api/plan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input: { ...input, muscles: input.muscles.map(label) }, days: input.days.map((d) => ({ index: d, name: DAY_NAMES[d] })), candidates }),
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    if (!res.ok) throw new Error(`planner ${res.status}`);
    const data = (await res.json()) as { summary: string; days: { weekday: number; name: string; focus: string; exercises: { id: string; sets: number; reps: number }[] }[] };
    const valid = new Set(candidates.map((c) => c.id));
    const days = data.days
      .filter((d) => input.days.includes(d.weekday))
      .map((d) => ({
        day: d.weekday,
        focus: d.focus,
        plan: {
          name: d.name.slice(0, 40),
          exercises: d.exercises
            .filter((e) => valid.has(e.id))
            .slice(0, 8)
            .map((e) => ({ exerciseId: e.id, sets: Math.min(6, Math.max(1, Math.round(e.sets))), reps: Math.min(100, Math.max(1, Math.round(e.reps))), weightKg: 0 })),
        },
      }))
      .filter((d) => d.plan.exercises.length > 0)
      .sort((a, b) => a.day - b.day);
    if (days.length !== input.days.length) throw new Error('planner returned an incomplete week');
    return { source: 'ai', summary: data.summary, days };
  } catch {
    return rulesPlan(input);
  }
}
