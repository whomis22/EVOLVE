import { LIBRARY_ROWS } from './library-rows';

export type MuscleGroup =
  | 'Glutes'
  | 'Legs'
  | 'Chest'
  | 'Back'
  | 'Shoulders'
  | 'Arms'
  | 'Core'
  | 'Cardio';

export type Difficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export type Exercise = {
  id: string;
  name: string;
  muscle: MuscleGroup;
  targets: string[];
  difficulty: Difficulty;
  equipment: string;
  /** Typical minutes for 3 working sets, used to estimate workout length. */
  minutes: number;
  defaultSets: number;
  defaultReps: number;
  steps: string[];
  /** Free Exercise DB id: gives the two demo photos and exact target muscles. */
  dbId?: string;
  /** Muscles in Free Exercise DB words (e.g. "quadriceps", "lats"). */
  primary?: string[];
  secondary?: string[];
  /** Free Exercise DB category: strength, stretching, cardio, plyometrics, powerlifting. */
  category?: string;
};

export const MUSCLE_GROUPS: MuscleGroup[] = [
  'Glutes',
  'Legs',
  'Chest',
  'Back',
  'Shoulders',
  'Arms',
  'Core',
  'Cardio',
];

export const EXERCISES: Exercise[] = [
  {
    id: 'hip-thrust',
    name: 'Barbell Hip Thrust',
    muscle: 'Glutes',
    targets: ['Glutes', 'Hamstrings'],
    difficulty: 'Intermediate',
    equipment: 'Barbell, bench',
    minutes: 8,
    defaultSets: 3,
    defaultReps: 10,
    steps: [
      'Sit with your upper back against a bench and the bar over your hips.',
      'Plant your feet hip-width apart, knees bent at about 90 degrees.',
      'Drive through your heels and squeeze your glutes to lift your hips.',
      'Pause at the top with ribs down, then lower with control.',
    ],
  },
  {
    id: 'glute-bridge',
    name: 'Glute Bridge',
    muscle: 'Glutes',
    targets: ['Glutes', 'Core'],
    difficulty: 'Beginner',
    equipment: 'Bodyweight',
    minutes: 5,
    defaultSets: 3,
    defaultReps: 15,
    steps: [
      'Lie on your back with knees bent and feet flat on the floor.',
      'Brace your core and press through your heels.',
      'Lift your hips until your body forms a straight line from knees to shoulders.',
      'Squeeze at the top, then lower slowly.',
    ],
  },
  {
    id: 'cable-kickback',
    name: 'Cable Kickback',
    muscle: 'Glutes',
    targets: ['Glutes'],
    difficulty: 'Beginner',
    equipment: 'Cable machine',
    minutes: 6,
    defaultSets: 3,
    defaultReps: 12,
    steps: [
      'Attach the ankle strap and face the machine, holding the frame.',
      'Keep a slight bend in your standing knee and a neutral spine.',
      'Kick the working leg back and up by squeezing your glute.',
      'Return slowly without letting the weight stack touch.',
    ],
  },
  {
    id: 'back-squat',
    name: 'Back Squat',
    muscle: 'Legs',
    targets: ['Quads', 'Glutes', 'Core'],
    difficulty: 'Intermediate',
    equipment: 'Barbell, rack',
    minutes: 10,
    defaultSets: 4,
    defaultReps: 8,
    steps: [
      'Set the bar on your upper back and step out of the rack.',
      'Stand with feet shoulder-width apart, toes slightly out.',
      'Sit down and back, keeping your chest up and knees tracking your toes.',
      'Go to at least parallel, then drive up through your whole foot.',
    ],
  },
  {
    id: 'goblet-squat',
    name: 'Goblet Squat',
    muscle: 'Legs',
    targets: ['Quads', 'Glutes'],
    difficulty: 'Beginner',
    equipment: 'Dumbbell or kettlebell',
    minutes: 6,
    defaultSets: 3,
    defaultReps: 12,
    steps: [
      'Hold a dumbbell vertically against your chest.',
      'Stand with feet slightly wider than hip-width.',
      'Squat down between your knees, elbows inside your thighs.',
      'Stand tall by pushing the floor away.',
    ],
  },
  {
    id: 'rdl',
    name: 'Romanian Deadlift',
    muscle: 'Legs',
    targets: ['Hamstrings', 'Glutes', 'Lower back'],
    difficulty: 'Intermediate',
    equipment: 'Barbell or dumbbells',
    minutes: 8,
    defaultSets: 3,
    defaultReps: 10,
    steps: [
      'Hold the weight in front of your thighs with soft knees.',
      'Push your hips back, sliding the weight down your legs.',
      'Stop when you feel a strong hamstring stretch, back flat.',
      'Drive your hips forward to stand up.',
    ],
  },
  {
    id: 'walking-lunge',
    name: 'Walking Lunge',
    muscle: 'Legs',
    targets: ['Quads', 'Glutes'],
    difficulty: 'Beginner',
    equipment: 'Bodyweight or dumbbells',
    minutes: 6,
    defaultSets: 3,
    defaultReps: 12,
    steps: [
      'Step forward into a long stride.',
      'Lower until both knees are bent about 90 degrees.',
      'Push through the front heel and bring the back leg through.',
      'Alternate legs as you walk forward.',
    ],
  },
  {
    id: 'leg-press',
    name: 'Leg Press',
    muscle: 'Legs',
    targets: ['Quads', 'Glutes'],
    difficulty: 'Beginner',
    equipment: 'Leg press machine',
    minutes: 7,
    defaultSets: 3,
    defaultReps: 12,
    steps: [
      'Sit with your back flat and feet shoulder-width on the platform.',
      'Release the safety and lower the sled until knees reach 90 degrees.',
      'Press back up without locking your knees.',
    ],
  },
  {
    id: 'bench-press',
    name: 'Bench Press',
    muscle: 'Chest',
    targets: ['Chest', 'Triceps', 'Front delts'],
    difficulty: 'Intermediate',
    equipment: 'Barbell, bench',
    minutes: 9,
    defaultSets: 4,
    defaultReps: 8,
    steps: [
      'Lie on the bench with eyes under the bar and feet planted.',
      'Grip slightly wider than shoulder-width and unrack.',
      'Lower the bar to your mid-chest with elbows at about 45 degrees.',
      'Press back up to straight arms.',
    ],
  },
  {
    id: 'push-up',
    name: 'Push-Up',
    muscle: 'Chest',
    targets: ['Chest', 'Triceps', 'Core'],
    difficulty: 'Beginner',
    equipment: 'Bodyweight',
    minutes: 5,
    defaultSets: 3,
    defaultReps: 12,
    steps: [
      'Start in a high plank with hands under your shoulders.',
      'Lower your chest toward the floor as one straight line.',
      'Press back up, keeping your core tight.',
    ],
  },
  {
    id: 'db-fly',
    name: 'Dumbbell Fly',
    muscle: 'Chest',
    targets: ['Chest'],
    difficulty: 'Intermediate',
    equipment: 'Dumbbells, bench',
    minutes: 6,
    defaultSets: 3,
    defaultReps: 12,
    steps: [
      'Lie on a bench with dumbbells above your chest, palms facing.',
      'With a soft bend in your elbows, open your arms wide.',
      'Stop at a comfortable stretch and bring the weights back together.',
    ],
  },
  {
    id: 'lat-pulldown',
    name: 'Lat Pulldown',
    muscle: 'Back',
    targets: ['Lats', 'Biceps'],
    difficulty: 'Beginner',
    equipment: 'Cable machine',
    minutes: 7,
    defaultSets: 3,
    defaultReps: 10,
    steps: [
      'Grip the bar slightly wider than your shoulders and sit tall.',
      'Pull the bar to your upper chest, driving your elbows down.',
      'Control the bar back up to full arm extension.',
    ],
  },
  {
    id: 'bent-row',
    name: 'Bent-Over Row',
    muscle: 'Back',
    targets: ['Upper back', 'Lats', 'Biceps'],
    difficulty: 'Intermediate',
    equipment: 'Barbell or dumbbells',
    minutes: 8,
    defaultSets: 3,
    defaultReps: 10,
    steps: [
      'Hinge forward with a flat back, weight hanging below your shoulders.',
      'Row the weight toward your lower ribs.',
      'Squeeze your shoulder blades, then lower with control.',
    ],
  },
  {
    id: 'pull-up',
    name: 'Pull-Up',
    muscle: 'Back',
    targets: ['Lats', 'Biceps', 'Core'],
    difficulty: 'Advanced',
    equipment: 'Pull-up bar',
    minutes: 6,
    defaultSets: 3,
    defaultReps: 6,
    steps: [
      'Hang from the bar with an overhand grip.',
      'Pull your chest toward the bar, leading with your elbows.',
      'Lower all the way down with control.',
    ],
  },
  {
    id: 'shoulder-press',
    name: 'Dumbbell Shoulder Press',
    muscle: 'Shoulders',
    targets: ['Delts', 'Triceps'],
    difficulty: 'Beginner',
    equipment: 'Dumbbells',
    minutes: 7,
    defaultSets: 3,
    defaultReps: 10,
    steps: [
      'Hold dumbbells at shoulder height, palms forward.',
      'Press overhead until your arms are straight.',
      'Lower back to shoulder height.',
    ],
  },
  {
    id: 'lateral-raise',
    name: 'Lateral Raise',
    muscle: 'Shoulders',
    targets: ['Side delts'],
    difficulty: 'Beginner',
    equipment: 'Dumbbells',
    minutes: 5,
    defaultSets: 3,
    defaultReps: 15,
    steps: [
      'Stand tall with light dumbbells at your sides.',
      'Raise your arms out to shoulder height with a soft elbow.',
      'Lower slowly.',
    ],
  },
  {
    id: 'bicep-curl',
    name: 'Bicep Curl',
    muscle: 'Arms',
    targets: ['Biceps'],
    difficulty: 'Beginner',
    equipment: 'Dumbbells',
    minutes: 5,
    defaultSets: 3,
    defaultReps: 12,
    steps: [
      'Stand with dumbbells at your sides, palms forward.',
      'Curl the weights up without swinging your elbows.',
      'Lower fully before the next rep.',
    ],
  },
  {
    id: 'tricep-dip',
    name: 'Bench Dip',
    muscle: 'Arms',
    targets: ['Triceps'],
    difficulty: 'Beginner',
    equipment: 'Bench',
    minutes: 5,
    defaultSets: 3,
    defaultReps: 12,
    steps: [
      'Place your hands on a bench behind you, legs out in front.',
      'Bend your elbows to lower your hips toward the floor.',
      'Press back up to straight arms.',
    ],
  },
  {
    id: 'plank',
    name: 'Plank',
    muscle: 'Core',
    targets: ['Abs', 'Obliques', 'Shoulders'],
    difficulty: 'Beginner',
    equipment: 'Bodyweight',
    minutes: 4,
    defaultSets: 3,
    defaultReps: 45,
    steps: [
      'Rest on your forearms with elbows under your shoulders.',
      'Make a straight line from head to heels.',
      'Brace your abs and breathe steadily. Reps are seconds held.',
    ],
  },
  {
    id: 'hanging-leg-raise',
    name: 'Hanging Leg Raise',
    muscle: 'Core',
    targets: ['Lower abs', 'Hip flexors'],
    difficulty: 'Advanced',
    equipment: 'Pull-up bar',
    minutes: 5,
    defaultSets: 3,
    defaultReps: 10,
    steps: [
      'Hang from a bar with your shoulders engaged.',
      'Raise your legs to hip height without swinging.',
      'Lower slowly.',
    ],
  },
  {
    id: 'dead-bug',
    name: 'Dead Bug',
    muscle: 'Core',
    targets: ['Deep core'],
    difficulty: 'Beginner',
    equipment: 'Bodyweight',
    minutes: 4,
    defaultSets: 3,
    defaultReps: 10,
    steps: [
      'Lie on your back, arms up and knees bent at 90 degrees.',
      'Lower the opposite arm and leg while keeping your low back down.',
      'Return and switch sides.',
    ],
  },
  {
    id: 'tricep-pushdown',
    name: 'Tricep Pushdown',
    muscle: 'Arms',
    targets: ['Triceps'],
    difficulty: 'Beginner',
    equipment: 'Cable machine',
    minutes: 5,
    defaultSets: 3,
    defaultReps: 12,
    steps: [
      'Stand facing the cable with a rope or bar at chest height.',
      'Pin your elbows to your sides.',
      'Push down until your arms are straight, then return slowly.',
    ],
  },
  {
    id: 'hammer-curl',
    name: 'Hammer Curl',
    muscle: 'Arms',
    targets: ['Biceps', 'Forearms'],
    difficulty: 'Beginner',
    equipment: 'Dumbbells',
    minutes: 5,
    defaultSets: 3,
    defaultReps: 12,
    steps: [
      'Hold dumbbells at your sides with palms facing each other.',
      'Curl up while keeping your palms facing in.',
      'Lower slowly.',
    ],
  },
  {
    id: 'leg-curl',
    name: 'Lying Leg Curl',
    muscle: 'Legs',
    targets: ['Hamstrings'],
    difficulty: 'Beginner',
    equipment: 'Leg curl machine',
    minutes: 6,
    defaultSets: 3,
    defaultReps: 12,
    steps: [
      'Lie face down with the pad just above your heels.',
      'Curl your heels toward your glutes.',
      'Lower with control.',
    ],
  },
  {
    id: 'crunch',
    name: 'Crunch',
    muscle: 'Core',
    targets: ['Abs'],
    difficulty: 'Beginner',
    equipment: 'Bodyweight',
    minutes: 4,
    defaultSets: 3,
    defaultReps: 15,
    steps: [
      'Lie on your back with knees bent and hands by your ears.',
      'Curl your shoulders off the floor using your abs.',
      'Lower slowly without pulling on your neck.',
    ],
  },
  {
    id: 'jump-rope',
    name: 'Jump Rope',
    muscle: 'Cardio',
    targets: ['Calves', 'Conditioning'],
    difficulty: 'Beginner',
    equipment: 'Jump rope',
    minutes: 6,
    defaultSets: 3,
    defaultReps: 60,
    steps: [
      'Hold the handles at hip height.',
      'Turn the rope with your wrists and jump just high enough to clear it.',
      'Land softly on the balls of your feet. Reps are seconds.',
    ],
  },
  {
    id: 'burpee',
    name: 'Burpee',
    muscle: 'Cardio',
    targets: ['Full body', 'Conditioning'],
    difficulty: 'Intermediate',
    equipment: 'Bodyweight',
    minutes: 5,
    defaultSets: 3,
    defaultReps: 10,
    steps: [
      'From standing, squat and place your hands on the floor.',
      'Jump your feet back into a plank.',
      'Jump your feet forward and leap up with arms overhead.',
    ],
  },
];

/** Demo photos come from Free Exercise DB (public domain). Swap this to self-host. */
export const EXERCISE_IMAGE_BASE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises';

/** Start and end position photos for an exercise, if it has them. */
export function exerciseImages(e: Exercise | undefined): string[] {
  if (!e?.dbId) return [];
  return [`${EXERCISE_IMAGE_BASE}/${e.dbId}/0.jpg`, `${EXERCISE_IMAGE_BASE}/${e.dbId}/1.jpg`];
}

/** Our hand-written exercises, matched to their Free Exercise DB entry for photos. */
const OWN_DB_IDS: Record<string, string> = {
  'hip-thrust': 'Barbell_Hip_Thrust',
  'glute-bridge': 'Butt_Lift_Bridge',
  'cable-kickback': 'One-Legged_Cable_Kickback',
  'back-squat': 'Barbell_Squat',
  'goblet-squat': 'Goblet_Squat',
  rdl: 'Romanian_Deadlift',
  'walking-lunge': 'Bodyweight_Walking_Lunge',
  'leg-press': 'Leg_Press',
  'bench-press': 'Barbell_Bench_Press_-_Medium_Grip',
  'push-up': 'Pushups',
  'db-fly': 'Dumbbell_Flyes',
  'lat-pulldown': 'Wide-Grip_Lat_Pulldown',
  'bent-row': 'Bent_Over_Barbell_Row',
  'pull-up': 'Pullups',
  'shoulder-press': 'Dumbbell_Shoulder_Press',
  'lateral-raise': 'Side_Lateral_Raise',
  'bicep-curl': 'Dumbbell_Bicep_Curl',
  'tricep-dip': 'Bench_Dips',
  plank: 'Plank',
  'hanging-leg-raise': 'Hanging_Leg_Raise',
  'dead-bug': 'Dead_Bug',
  'tricep-pushdown': 'Triceps_Pushdown',
  'hammer-curl': 'Hammer_Curls',
  'leg-curl': 'Lying_Leg_Curls',
  crunch: 'Crunches',
  'jump-rope': 'Rope_Jumping',
  burpee: 'Burpees',
};

const GROUP_OF: Record<string, MuscleGroup> = {
  chest: 'Chest',
  biceps: 'Arms',
  triceps: 'Arms',
  forearms: 'Arms',
  lats: 'Back',
  'middle back': 'Back',
  'lower back': 'Back',
  traps: 'Back',
  shoulders: 'Shoulders',
  abdominals: 'Core',
  quadriceps: 'Legs',
  hamstrings: 'Legs',
  calves: 'Legs',
  adductors: 'Legs',
  abductors: 'Legs',
  glutes: 'Glutes',
};

const LEVELS: Difficulty[] = ['Beginner', 'Intermediate', 'Advanced'];
const cap = (t: string) => t.replace(/\b\w/g, (c) => c.toUpperCase());

const ROW_BY_ID = new Map(LIBRARY_ROWS.map((r) => [r[0], r]));

// Give our own exercises their photos and exact muscles.
for (const e of EXERCISES) {
  const row = ROW_BY_ID.get(OWN_DB_IDS[e.id]);
  if (!row) continue;
  e.dbId = row[0];
  e.primary = row[4];
  e.secondary = row[5];
}
const OWN_DB = new Set(Object.values(OWN_DB_IDS));

/** The full library: our own exercises first, then 800 more from Free Exercise DB. */
export const LIBRARY: Exercise[] = [
  ...EXERCISES,
  ...LIBRARY_ROWS.filter((r) => !OWN_DB.has(r[0])).map(
    ([id, name, level, equipment, primary, secondary, category, steps]): Exercise => {
      const cardio = category === 'cardio' || category === 'plyometrics';
      const stretch = category === 'stretching';
      return {
        id: `db:${id}`,
        dbId: id,
        name,
        muscle: category === 'cardio' ? 'Cardio' : GROUP_OF[primary[0]] ?? 'Core',
        targets: [...primary, ...secondary].slice(0, 3).map(cap),
        primary,
        secondary,
        category,
        difficulty: LEVELS[level],
        equipment: cap(equipment),
        minutes: stretch ? 3 : cardio ? 6 : 6,
        defaultSets: stretch ? 2 : 3,
        defaultReps: stretch ? 30 : cardio ? 12 : 10,
        steps,
      };
    },
  ),
];

const BY_ID = new Map(LIBRARY.map((e) => [e.id, e]));
export const exerciseById = (id: string) => BY_ID.get(id);

export const MUSCLE_ICONS: Record<MuscleGroup, string> = {
  Glutes: 'body',
  Legs: 'walk',
  Chest: 'barbell',
  Back: 'git-pull-request',
  Shoulders: 'triangle',
  Arms: 'barbell-outline',
  Core: 'ellipse-outline',
  Cardio: 'heart',
};
