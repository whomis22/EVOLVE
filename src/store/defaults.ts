import type { AppState, DayPlan } from './types';
import { templateById } from '@/data/programs';
import { exerciseById } from '@/data/exercises';

export function planFromTemplate(templateId: string): DayPlan {
  const t = templateById(templateId)!;
  return {
    name: t.name,
    exercises: t.exerciseIds.map((id) => {
      const e = exerciseById(id)!;
      return { exerciseId: id, sets: e.defaultSets, reps: e.defaultReps, weightKg: 0 };
    }),
  };
}

/** Example plan from the design: Monday lower, Wednesday full, Friday upper. Users change it. */
export function examplePlans(days: number[]): Record<number, DayPlan> {
  const rotation = ['lower-body', 'full-body', 'upper-body', 'glute-focus', 'core-burn', 'hiit-cardio'];
  const out: Record<number, DayPlan> = {};
  [...days].sort((a, b) => a - b).forEach((d, i) => {
    out[d] = planFromTemplate(rotation[i % rotation.length]);
  });
  return out;
}

export const DEFAULT_STATE: AppState = {
  version: 1,
  profile: {
    name: '',
    email: '',
    gender: 'female',
    theme: 'pink',
    heightCm: null,
    currentWeightKg: null,
    dreamWeightKg: null,
    goal: null,
    level: 'Beginner',
    trainingDays: [0, 2, 4],
    currentShape: null,
    dreamShape: null,
    avatarUri: null,
    scanned: false,
    onboarded: false,
  },
  plans: examplePlans([0, 2, 4]),
  routines: [],
  routineDraft: [],
  activeSession: null,
  logs: [],
  health: {
    weights: [],
    water: {},
    sleep: {},
    steps: {},
    heartRate: [],
    goals: { waterMl: 2500, sleepMin: 480, steps: 10000 },
    appleHealthConnected: false,
  },
  settings: {
    notifications: true,
    workoutReminders: true,
    reminderHour: 18,
    shareAnalytics: false,
  },
  subscription: { plan: 'free', renewsAt: null },
};
