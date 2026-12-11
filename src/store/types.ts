import type { AccountTheme } from '@/constants/theme';
import type { Difficulty } from '@/data/exercises';
import type { FitnessGoal } from '@/data/programs';

export type Gender = 'female' | 'male';
export type DataSource = 'manual' | 'apple-health';

/** 0..1 sliders that drive the dotted figure. */
export type BodyShape = { fat: number; muscle: number };

export type Profile = {
  name: string;
  /** The name people choose to go by in the app (letters, numbers, . and _). */
  username?: string;
  email: string;
  /** Stable Apple ID user id when the person used Sign in with Apple. Stored on this phone only. */
  appleUserId?: string | null;
  gender: Gender;
  theme: AccountTheme;
  heightCm: number | null;
  currentWeightKg: number | null;
  dreamWeightKg: number | null;
  goal: FitnessGoal | null;
  level: Difficulty;
  /** Monday = 0 ... Sunday = 6. */
  trainingDays: number[];
  currentShape: BodyShape | null;
  dreamShape: BodyShape | null;
  avatarUri: string | null;
  /** True once the body scan has been done at least once. */
  scanned: boolean;
  /** The person's own outline from their scan, drawn as glowing particles (no photo). */
  scanFigure?: string | null;
  onboarded: boolean;
  /** Show the warm "welcome home" greeting once: 'new' after setup, 'back' after signing in again. */
  welcome?: 'new' | 'back' | null;
};

export type PlanExercise = {
  exerciseId: string;
  sets: number;
  reps: number;
  weightKg: number;
};

export type DayPlan = {
  name: string;
  exercises: PlanExercise[];
};

export type LoggedSet = { reps: number; weightKg: number; done: boolean };

/** A workout the person put together themselves from the muscle grid. */
export type Routine = {
  id: string;
  name: string;
  createdAt: string;
  exercises: PlanExercise[];
};

/** A workout in progress, kept so ticks survive leaving the screen or closing the app. */
export type ActiveSession = {
  /** Weekday index as a string, or "r:<routineId>". */
  key: string;
  startedAt: number;
  sets: LoggedSet[][];
};

export type WorkoutLog = {
  id: string;
  /** ISO timestamp when finished. */
  finishedAt: string;
  name: string;
  durationMin: number;
  calories: number;
  exercises: { exerciseId: string; sets: LoggedSet[] }[];
};

export type Reading<T = number> = { date: string; value: T; source: DataSource };

export type Health = {
  weights: Reading[];
  /** dayKey -> ml */
  water: Record<string, number>;
  /** dayKey -> minutes */
  sleep: Record<string, Reading>;
  steps: Record<string, Reading>;
  heartRate: Reading[];
  goals: { waterMl: number; sleepMin: number; steps: number };
  appleHealthConnected: boolean;
};

export type Settings = {
  notifications: boolean;
  workoutReminders: boolean;
  reminderHour: number;
  shareAnalytics: boolean;
};

export type Subscription = {
  plan: 'free' | 'plus-monthly' | 'plus-annual' | 'elite-monthly';
  renewsAt: string | null;
};

export type AppState = {
  version: 1;
  profile: Profile;
  /** Keyed by weekday index. */
  plans: Record<number, DayPlan>;
  routines: Routine[];
  /** Exercise ids picked from the muscle grid, not yet saved as a routine. */
  routineDraft: string[];
  activeSession: ActiveSession | null;
  logs: WorkoutLog[];
  health: Health;
  settings: Settings;
  subscription: Subscription;
};
