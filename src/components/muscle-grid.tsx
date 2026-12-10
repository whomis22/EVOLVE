import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { MaxContentWidth, Spacing } from '@/constants/theme';
import { EXERCISES, type Exercise } from '@/data/exercises';
import { usePalette } from '@/hooks/use-palette';
import type { MuscleTag } from '@/lib/body-model';
import { ATHLETIC } from '@/lib/body';
import { useStore } from '@/store/store';
import { DottedBody } from './dotted-body';
import { Txt, tap } from './ui';

export type MuscleTile = {
  tag: Exclude<MuscleTag, 'none'>;
  label: string;
  view: 'front' | 'back';
  yRange: [number, number];
  /** Words matched against an exercise's targeted muscles. */
  match: string[];
};

const UPPER: [number, number] = [0.95, 1.76];
const LEGS: [number, number] = [0.32, 1.12];

export const MUSCLE_TILES: MuscleTile[] = [
  { tag: 'chest', label: 'Chest', view: 'front', yRange: UPPER, match: ['chest'] },
  { tag: 'biceps', label: 'Biceps', view: 'front', yRange: UPPER, match: ['biceps'] },
  { tag: 'triceps', label: 'Triceps', view: 'back', yRange: UPPER, match: ['triceps'] },
  { tag: 'back', label: 'Back', view: 'back', yRange: UPPER, match: ['lats', 'upper back', 'lower back'] },
  { tag: 'shoulders', label: 'Shoulders', view: 'front', yRange: UPPER, match: ['delts', 'shoulders'] },
  { tag: 'abs', label: 'Abs', view: 'front', yRange: [0.8, 1.6], match: ['abs', 'obliques', 'core'] },
  { tag: 'quads', label: 'Quadriceps', view: 'front', yRange: LEGS, match: ['quads'] },
  { tag: 'hamstrings', label: 'Hamstrings', view: 'back', yRange: LEGS, match: ['hamstrings'] },
  { tag: 'glutes', label: 'Glutes', view: 'back', yRange: [0.5, 1.2], match: ['glutes'] },
];

export const tileMatches = (tile: MuscleTile, e: Exercise) =>
  e.targets.some((t) => tile.match.some((m) => t.toLowerCase().includes(m)));

/** 3-column grid of full-body cards, each with one muscle group glowing. */
export function MuscleGrid({ onSelect }: { onSelect: (tile: MuscleTile) => void }) {
  const p = usePalette();
  const { state } = useStore();
  const { width } = useWindowDimensions();
  const w = (Math.min(width, MaxContentWidth) - Spacing.xl * 2 - Spacing.sm * 2) / 3;
  return (
    <View style={styles.grid}>
      {MUSCLE_TILES.map((tile) => (
        <Pressable
          key={tile.tag}
          accessibilityRole="button"
          accessibilityLabel={tile.label}
          onPress={() => {
            tap();
            onSelect(tile);
          }}
          style={({ pressed }) => [styles.card, { width: w, borderColor: p.border }, pressed && { opacity: 0.7 }]}>
          <DottedBody
            gender={state.profile.gender}
            shape={ATHLETIC}
            color={p.accent}
            width={w - 8}
            height={(w - 8) * 1.75}
            density={1500}
            highlight={tile.tag}
            view={tile.view}
            interactive={false}
            animated={false}
            sway={0}
            floor={false}
            restColor={`${p.accent}38`}
          />
          <Txt variant="label" style={{ marginTop: 6 }}>{tile.label}</Txt>
          <Txt variant="caption" color="muted">{`${EXERCISES.filter((e) => tileMatches(tile, e)).length} exercises`}</Txt>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  card: { alignItems: 'center', borderRadius: 18, borderWidth: 1, backgroundColor: '#111114', paddingTop: 8, paddingBottom: 10 },
});
