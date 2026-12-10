/**
 * Procedural 3D point cloud of a human body.
 *
 * The body is built from tapered tubes (limbs, torso) and ellipsoids (head, muscles),
 * then points are scattered over their surfaces in proportion to area. Shape sliders
 * (fat, muscle) and gender change the proportions, so "your body" and "dream body"
 * come from the same model.
 *
 * Units are metres for a ~1.72 m person. x = right, y = up, z = toward the viewer.
 */
import type { BodyShape, Gender } from '@/store/types';

export type Pose = 'stand' | 'flex';

type V3 = [number, number, number];

type Role = 'head' | 'neck' | 'torso' | 'hips' | 'cap' | 'chest' | 'abs' | 'glute' | 'thigh' | 'knee' | 'calf' | 'foot' | 'delt' | 'upperArm' | 'bicep' | 'forearm' | 'hand';
type Tube = { kind: 'tube'; role: Role; a: V3; b: V3; ra: [number, number]; rb: [number, number] };
type Ellipsoid = { kind: 'ell'; role: Role; c: V3; r: V3 };

/** Muscle tags carried by every point, used to light up one muscle group. */
export const MUSCLE_TAG = {
  none: 0,
  chest: 1,
  biceps: 2,
  triceps: 3,
  back: 4,
  shoulders: 5,
  abs: 6,
  quads: 7,
  hamstrings: 8,
  glutes: 9,
} as const;
export type MuscleTag = keyof typeof MUSCLE_TAG;

/** Values per point in the generated array: x, y, z, phase, tag. */
export const STRIDE = 5;
type Part = Tube | Ellipsoid;

export const BODY_HEIGHT = 1.74;

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildParts(gender: Gender, shape: BodyShape, pose: Pose): Part[] {
  const f = shape.fat;
  const m = shape.muscle;
  const female = gender === 'female';
  const parts: Part[] = [];
  let role: Role = 'torso';
  const tube = (a: V3, b: V3, ra: [number, number], rb: [number, number]) =>
    parts.push({ kind: 'tube', role, a, b, ra, rb });
  const ell = (c: V3, r: V3) => parts.push({ kind: 'ell', role, c, r });
  const as = (r: Role) => {
    role = r;
  };

  // Head and neck
  as('head');
  ell([0, 1.615, 0.005], female ? [0.072, 0.105, 0.088] : [0.078, 0.11, 0.093]);
  as('neck');
  tube([0, 1.47, 0], [0, 1.545, 0.005], [0.046 + m * 0.012, 0.048], [0.042, 0.044]);

  // Torso: shoulders -> waist -> hips
  const shoulderRx = (female ? 0.155 : 0.185) + m * (female ? 0.035 : 0.065) + f * 0.025;
  const chestRz = (female ? 0.09 : 0.1) + f * 0.035 + m * 0.025;
  const waistRx = (female ? 0.095 : 0.112) + f * 0.085 + m * 0.008;
  const waistRz = (female ? 0.072 : 0.082) + f * 0.075;
  const hipRx = (female ? 0.155 : 0.135) + f * 0.085 + m * 0.02;
  const hipRz = (female ? 0.105 : 0.1) + f * 0.055;

  as('torso');
  tube([0, 1.44, 0], [0, 1.06, 0.005], [shoulderRx, chestRz], [waistRx, waistRz]);
  as('hips');
  tube([0, 1.06, 0.005], [0, 0.86, 0], [waistRx, waistRz], [hipRx, hipRz]);
  // Shoulder cap so the top of the torso is closed
  as('cap');
  ell([0, 1.43, 0], [shoulderRx * 0.92, 0.045, chestRz * 0.95]);

  as('chest');
  if (female) {
    const s = 1 + f * 0.45;
    // Upper chest above the bust
    ell([0, 1.37, 0.085], [0.12, 0.045, 0.03]);
    ell([-0.065, 1.3, 0.075], [0.06 * s, 0.056 * s, 0.05 * s]);
    ell([0.065, 1.3, 0.075], [0.06 * s, 0.056 * s, 0.05 * s]);
  } else {
    const s = 0.8 + m * 0.5;
    ell([-0.07, 1.33, 0.07], [0.075 * s, 0.05 * s, 0.035 * s]);
    ell([0.07, 1.33, 0.07], [0.075 * s, 0.05 * s, 0.035 * s]);
  }
  // Abs hint for muscular builds
  as('abs');
  if (m < 0.35 || f > 0.55) {
    ell([0, 1.12, waistRz * 0.82], [0.065, 0.12, 0.018]);
  } else {
    // Six-pack: three rows of paired blocks down the front of the stomach.
    const d = 0.012 + m * 0.012;
    for (const [y, z] of [[1.21, 0.9], [1.14, 0.95], [1.07, 0.97]] as const) {
      for (const side of [-1, 1]) ell([side * 0.03, y, waistRz * z + d * 0.5], [0.027, 0.03, d]);
    }
    // Obliques / V-line
    for (const side of [-1, 1]) ell([side * (waistRx * 0.82), 1.06, waistRz * 0.45], [0.02, 0.07, 0.02]);
  }

  // Glutes
  as('glute');
  const g = (female ? 1.05 : 0.85) + f * 0.3 + m * 0.25;
  ell([-0.07, 0.9, -0.055], [0.08 * g, 0.085 * g, 0.065 * g]);
  ell([0.07, 0.9, -0.055], [0.08 * g, 0.085 * g, 0.065 * g]);

  // Legs
  for (const side of [-1, 1]) {
    const hx = side * (hipRx * 0.55);
    as('thigh');
    const thighR = (female ? 0.078 : 0.074) + f * 0.05 + m * 0.022;
    tube([hx, 0.88, 0], [side * 0.085, 0.49, 0.005], [thighR, thighR * 1.05], [0.052 + f * 0.012, 0.055]);
    // Quad sweep on the front of the thigh
    if (m > 0.3) ell([side * 0.098, 0.68, thighR * 0.55], [thighR * 0.62, 0.15, thighR * 0.45 + m * 0.01]);
    // Knee
    as('knee');
    ell([side * 0.085, 0.48, 0.012], [0.054, 0.05, 0.055]);
    as('calf');
    const calfR = 0.05 + f * 0.018 + m * 0.018;
    tube([side * 0.085, 0.47, 0.0], [side * 0.08, 0.09, -0.005], [calfR * 0.95, calfR * 1.1], [0.031, 0.034]);
    // Calf muscle at the back
    if (m > 0.3) ell([side * 0.085, 0.36, -calfR * 0.45], [calfR * 0.8, 0.075, calfR * 0.7]);
    // Foot
    as('foot');
    tube([side * 0.08, 0.055, -0.02], [side * 0.09, 0.03, 0.13], [0.034, 0.03], [0.036, 0.018]);
  }

  // Arms
  for (const side of [-1, 1]) {
    const sx = side * (shoulderRx - 0.015);
    const upperR = 0.038 + f * 0.022 + m * (female ? 0.014 : 0.026);
    const foreR = 0.032 + f * 0.01 + m * 0.012;
    // Deltoid
    as('delt');
    ell([sx, 1.4, 0], [0.055 + m * 0.025, 0.055 + m * 0.02, 0.055 + m * 0.02]);
    if (pose === 'stand') {
      // Arms angled slightly away from the body so they read clearly.
      const elbow: V3 = [sx + side * 0.1, 1.12, -0.01];
      const wrist: V3 = [sx + side * 0.155, 0.87, 0.03];
      as('upperArm');
      tube([sx, 1.4, 0], elbow, [upperR, upperR], [upperR * 0.8, upperR * 0.8]);
      if (m > 0.3) {
        as('bicep');
        ell([sx + side * 0.05, 1.27, upperR * 0.45], [upperR * 0.75, 0.065, upperR * 0.6 + m * 0.008]);
        as('upperArm');
        ell([sx + side * 0.055, 1.28, -upperR * 0.45], [upperR * 0.75, 0.07, upperR * 0.6]);
      }
      as('forearm');
      tube(elbow, wrist, [foreR, foreR], [foreR * 0.72, foreR * 0.65]);
      as('hand');
      ell([wrist[0] + side * 0.005, wrist[1] - 0.075, wrist[2] + 0.005], [0.022, 0.055, 0.038]);
    } else {
      // Double-bicep flex: upper arms out, forearms up.
      const elbow: V3 = [sx + side * 0.27, 1.45, 0.0];
      const wrist: V3 = [sx + side * 0.25, 1.72, 0.02];
      as('upperArm');
      tube([sx, 1.4, 0], elbow, [upperR, upperR], [upperR * 0.8, upperR * 0.8]);
      as('bicep');
      ell([sx + side * 0.14, 1.455, 0.01], [0.07, upperR * 1.35, upperR * 1.2]);
      as('forearm');
      tube(elbow, wrist, [foreR * 1.05, foreR], [foreR * 0.72, foreR * 0.65]);
      as('hand');
      ell([wrist[0], wrist[1] + 0.06, wrist[2]], [0.03, 0.05, 0.045]);
    }
  }
  return parts;
}

const len = (v: V3) => Math.hypot(v[0], v[1], v[2]);
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const norm = (v: V3): V3 => {
  const l = len(v) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

function area(p: Part): number {
  if (p.kind === 'tube') {
    const l = len(sub(p.b, p.a));
    const r = (p.ra[0] + p.ra[1] + p.rb[0] + p.rb[1]) / 4;
    return 2 * Math.PI * r * l;
  }
  const [a, b, c] = p.r;
  const k = 1.6;
  return 4 * Math.PI * Math.pow((Math.pow(a * b, k) + Math.pow(a * c, k) + Math.pow(b * c, k)) / 3, 1 / k);
}

function tagFor(role: Role, x: number, y: number, z: number, front: boolean, pose: Pose): number {
  const T = MUSCLE_TAG;
  switch (role) {
    case 'chest':
      return T.chest;
    case 'abs':
      return T.abs;
    case 'glute':
      return T.glutes;
    case 'delt':
      return T.shoulders;
    case 'bicep':
      return T.biceps;
    case 'upperArm':
      // Standing: front of the upper arm is biceps, back is triceps. Flexing: top vs bottom.
      if (pose === 'flex') return y > 1.44 ? T.biceps : T.triceps;
      return front ? T.biceps : T.triceps;
    case 'thigh':
      return front ? T.quads : T.hamstrings;
    case 'torso':
      if (!front) return y > 1.0 ? T.back : T.none;
      if (y > 1.27) return T.chest;
      if (Math.abs(x) < 0.09 && y < 1.24) return T.abs;
      return T.none;
    case 'hips':
      if (front && Math.abs(x) < 0.08 && y > 0.94) return T.abs;
      return T.none;
    default:
      return T.none;
  }
}

/**
 * Flat array [x, y, z, phase, tag, ...] (see STRIDE). Phase (0..2π) drives twinkle;
 * tag is a MUSCLE_TAG value.
 */
export function generateBodyPoints(
  gender: Gender,
  shape: BodyShape,
  count: number,
  pose: Pose = 'stand',
  seed = 7,
): number[] {
  const rnd = mulberry32(seed);
  const parts = buildParts(gender, shape, pose);
  // Muscle parts get extra dots so they glow brighter and read as definition.
  const BOOST: Partial<Record<Role, number>> = { chest: 1.5, abs: 1.8, bicep: 1.6, delt: 1.5, glute: 1.3, head: 1.3, forearm: 1.2, hand: 1.3 };
  const areas = parts.map((p) => area(p) * (BOOST[p.role] ?? 1));
  const total = areas.reduce((s, a) => s + a, 0);
  const out: number[] = [];

  parts.forEach((p, i) => {
    const n = Math.max(6, Math.round((areas[i] / total) * count));
    for (let k = 0; k < n; k++) {
      // Slightly inside the surface so the figure reads as volume, not a shell.
      const depth = 0.86 + rnd() * 0.16;
      let x: number, y: number, z: number;
      let front: boolean;
      if (p.kind === 'tube') {
        const t = rnd();
        const phi = rnd() * Math.PI * 2;
        const d = norm(sub(p.b, p.a));
        const ref: V3 = Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
        const u = norm(cross(d, ref));
        const v = cross(u, d);
        const rx = (p.ra[0] + (p.rb[0] - p.ra[0]) * t) * depth;
        const rz = (p.ra[1] + (p.rb[1] - p.ra[1]) * t) * depth;
        const cx = p.a[0] + (p.b[0] - p.a[0]) * t;
        const cy = p.a[1] + (p.b[1] - p.a[1]) * t;
        const cz = p.a[2] + (p.b[2] - p.a[2]) * t;
        const c = Math.cos(phi) * rx;
        const s = Math.sin(phi) * rz;
        // u is perpendicular to the limb in the frontal plane; v points front/back.
        x = cx + u[0] * c + v[0] * s;
        y = cy + u[1] * c + v[1] * s;
        z = cz + u[2] * c + v[2] * s;
        front = z - cz > 0;
      } else {
        const theta = Math.acos(2 * rnd() - 1);
        const phi = rnd() * Math.PI * 2;
        x = p.c[0] + p.r[0] * depth * Math.sin(theta) * Math.cos(phi);
        y = p.c[1] + p.r[1] * depth * Math.cos(theta);
        z = p.c[2] + p.r[2] * depth * Math.sin(theta) * Math.sin(phi);
        front = z - p.c[2] > 0;
      }
      out.push(x, y, z, rnd() * Math.PI * 2, tagFor(p.role, x, y, z, front, pose));
    }
  });
  return out;
}
