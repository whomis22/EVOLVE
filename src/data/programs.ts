import type { Difficulty } from './exercises';

export type FitnessGoal =
  | 'build-muscle'
  | 'lose-fat'
  | 'gain-weight'
  | 'improve-fitness'
  | 'maintain-weight';

export const GOALS: { id: FitnessGoal; label: string; icon: string }[] = [
  { id: 'build-muscle', label: 'Build Muscle', icon: 'barbell' },
  { id: 'lose-fat', label: 'Lose Fat', icon: 'flame' },
  { id: 'gain-weight', label: 'Gain Weight', icon: 'trending-up' },
  { id: 'improve-fitness', label: 'Improve Fitness', icon: 'pulse' },
  { id: 'maintain-weight', label: 'Maintain Weight', icon: 'scale' },
];

export const goalLabel = (g: FitnessGoal) => GOALS.find((x) => x.id === g)?.label ?? '';

export type TemplateWorkout = {
  id: string;
  name: string;
  focus: string;
  exerciseIds: string[];
};

/** Ready-made sessions shown in "Explore workouts" and used for plan suggestions. */
export const TEMPLATE_WORKOUTS: TemplateWorkout[] = [
  {
    id: 'lower-body',
    name: 'Lower Body',
    focus: 'Legs & glutes',
    exerciseIds: ['back-squat', 'rdl', 'walking-lunge', 'leg-press'],
  },
  {
    id: 'full-body',
    name: 'Full Body',
    focus: 'Everything',
    exerciseIds: ['goblet-squat', 'push-up', 'bent-row', 'shoulder-press', 'plank'],
  },
  {
    id: 'upper-body',
    name: 'Upper Body',
    focus: 'Chest, back & arms',
    exerciseIds: ['bench-press', 'lat-pulldown', 'shoulder-press', 'bicep-curl', 'tricep-dip'],
  },
  {
    id: 'glute-focus',
    name: 'Glute Focus',
    focus: 'Glutes',
    exerciseIds: ['hip-thrust', 'glute-bridge', 'cable-kickback', 'rdl'],
  },
  {
    id: 'core-burn',
    name: 'Core Burn',
    focus: 'Core',
    exerciseIds: ['plank', 'dead-bug', 'hanging-leg-raise'],
  },
  {
    id: 'hiit-cardio',
    name: 'HIIT Cardio',
    focus: 'Conditioning',
    exerciseIds: ['jump-rope', 'burpee', 'walking-lunge', 'push-up'],
  },
];

export type Program = {
  id: string;
  name: string;
  goal: FitnessGoal;
  level: Difficulty;
  weeks: number;
  perWeek: number;
  description: string;
  /** Workouts that repeat through the week, in order. */
  rotation: string[];
};

export const PROGRAMS: Program[] = [
  {
    id: 'foundations',
    name: 'Foundations',
    goal: 'improve-fitness',
    level: 'Beginner',
    weeks: 4,
    perWeek: 3,
    description: 'Learn the key movements and build a steady habit.',
    rotation: ['full-body', 'core-burn', 'full-body'],
  },
  {
    id: 'lean-and-strong',
    name: 'Lean & Strong',
    goal: 'lose-fat',
    level: 'Beginner',
    weeks: 6,
    perWeek: 4,
    description: 'Strength work plus conditioning to drop fat and keep muscle.',
    rotation: ['lower-body', 'hiit-cardio', 'upper-body', 'core-burn'],
  },
  {
    id: 'sculpt',
    name: 'Sculpt',
    goal: 'build-muscle',
    level: 'Intermediate',
    weeks: 8,
    perWeek: 4,
    description: 'Glute and lower-body emphasis with balanced upper days.',
    rotation: ['glute-focus', 'upper-body', 'lower-body', 'core-burn'],
  },
  {
    id: 'mass-builder',
    name: 'Mass Builder',
    goal: 'gain-weight',
    level: 'Intermediate',
    weeks: 8,
    perWeek: 4,
    description: 'Heavier compound lifts to add size.',
    rotation: ['upper-body', 'lower-body', 'upper-body', 'lower-body'],
  },
  {
    id: 'maintain',
    name: 'Stay Sharp',
    goal: 'maintain-weight',
    level: 'Beginner',
    weeks: 4,
    perWeek: 3,
    description: 'Balanced sessions to hold your shape and energy.',
    rotation: ['full-body', 'hiit-cardio', 'full-body'],
  },
  {
    id: 'athlete',
    name: 'Athlete',
    goal: 'improve-fitness',
    level: 'Advanced',
    weeks: 10,
    perWeek: 5,
    description: 'High-volume strength and conditioning.',
    rotation: ['lower-body', 'upper-body', 'hiit-cardio', 'glute-focus', 'full-body'],
  },
];

export const templateById = (id: string) => TEMPLATE_WORKOUTS.find((w) => w.id === id);
export const programById = (id: string) => PROGRAMS.find((p) => p.id === id);

/** Workouts to suggest after the body scan, based on the chosen goal. */
export function recommendFor(goal: FitnessGoal): { programs: Program[]; workouts: TemplateWorkout[] } {
  const workoutIds: Record<FitnessGoal, string[]> = {
    'build-muscle': ['glute-focus', 'upper-body', 'lower-body'],
    'lose-fat': ['hiit-cardio', 'full-body', 'core-burn'],
    'gain-weight': ['upper-body', 'lower-body', 'full-body'],
    'improve-fitness': ['full-body', 'hiit-cardio', 'core-burn'],
    'maintain-weight': ['full-body', 'core-burn', 'lower-body'],
  };
  return {
    programs: PROGRAMS.filter((p) => p.goal === goal),
    workouts: workoutIds[goal].map((id) => templateById(id)!).filter(Boolean),
  };
}
