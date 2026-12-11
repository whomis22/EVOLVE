import { weekdayIndex } from './dates';

/** The next weekday (today included) that has a planned workout. */
export function nextPlannedDay(plans: Record<number, unknown>, from = weekdayIndex()): number | null {
  const days = Object.keys(plans).map(Number);
  if (days.length === 0) return null;
  for (let i = 0; i < 7; i++) {
    const d = (from + i) % 7;
    if (days.includes(d)) return d;
  }
  return null;
}

export const PLAN_LABEL = {
  free: 'Free',
  'plus-monthly': 'EVOLVE+ · Monthly',
  'plus-annual': 'EVOLVE+ · Yearly',
  'elite-monthly': 'ELITE · Monthly',
} as const;
