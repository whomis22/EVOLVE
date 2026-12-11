import { exerciseById } from '@/data/exercises';
import { useStore } from '@/store/store';
import type { PlanExercise, Routine } from '@/store/types';

/** The routine being put together from the muscle grid. */
export function useRoutineDraft() {
  const { state, update } = useStore();
  const ids = state.routineDraft ?? [];
  return {
    ids,
    has: (id: string) => ids.includes(id),
    toggle: (id: string) =>
      update((s) => {
        const cur = s.routineDraft ?? [];
        return { ...s, routineDraft: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] };
      }),
    clear: () => update((s) => ({ ...s, routineDraft: [] })),
  };
}

export const toPlanExercise = (id: string): PlanExercise => {
  const e = exerciseById(id);
  return { exerciseId: id, sets: e?.defaultSets ?? 3, reps: e?.defaultReps ?? 10, weightKg: 0 };
};

export const routineMinutes = (r: { exercises: PlanExercise[] }) =>
  Math.round(r.exercises.reduce((s, e) => s + (exerciseById(e.exerciseId)?.minutes ?? 5) * (e.sets / 3), 0));

export const newRoutineId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export type { Routine };
