import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { MaxContentWidth, Spacing } from '@/constants/theme';
import type { Exercise } from '@/data/exercises';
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

/** 3-column grid of dotted figures, each with one muscle group glowing. */
export function MuscleGrid({ onSelect }: { onSelect: (tile: MuscleTile) => void }) {
  const p = usePalette();
  const { state } = useStore();
  const { width } = useWindowDimensions();
  const gender = state.profile.gender;
  const shape = ATHLETIC;
  const w = (Math.min(width, MaxContentWidth) - Spacing.xl * 2 - Spacing.md * 2) / 3;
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
          style={({ pressed }) => [{ width: w, alignItems: 'center' }, pressed && { opacity: 0.7 }]}>
          <DottedBody
            gender={gender}
            shape={shape}
            color={p.accent}
            width={w}
            height={w * 1.15}
            density={1900}
            highlight={tile.tag}
            view={tile.view}
            yRange={tile.yRange}
            interactive={false}
            animated={false}
            sway={0}
            floor={false}
          />
          <Txt variant="label" align="center" style={{ marginTop: 6 }}>{tile.label}</Txt>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  map: { flexDirection: 'row', gap: Spacing.md, backgroundColor: '#0B0B0D', borderRadius: 24, borderWidth: 1, paddingVertical: Spacing.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: Spacing.lg },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md, rowGap: Spacing.xl },
});

/**
 * Body map: one large front and back dotted figure with the selected muscle lit,
 * and a row of muscle chips to switch between groups.
 */
export function MuscleMap({ value, onChange }: { value: MuscleTile; onChange: (tile: MuscleTile) => void }) {
  const p = usePalette();
  const { state } = useStore();
  const { width } = useWindowDimensions();
  const W = Math.min(width, MaxContentWidth) - Spacing.xl * 2;
  const fw = (W - Spacing.md) / 2;
  return (
    <View>
      <View style={[styles.map, { borderColor: p.border }]}>
        {(['front', 'back'] as const).map((side) => (
          <View key={side} style={{ alignItems: 'center' }}>
            <DottedBody
              gender={state.profile.gender}
              shape={ATHLETIC}
              color={p.accent}
              width={fw}
              height={fw * 2}
              density={2600}
              highlight={value.tag}
              view={side}
              interactive={false}
              animated={false}
              sway={0}
              floor={false}
              restColor="#FFFFFF38"
            />
            <Txt variant="caption" color="muted">{side === 'front' ? 'FRONT' : 'BACK'}</Txt>
          </View>
        ))}
      </View>
      <View style={styles.chips}>
        {MUSCLE_TILES.map((t) => {
          const on = t.tag === value.tag;
          return (
            <Pressable
              key={t.tag}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => {
                tap();
                onChange(t);
              }}
              style={[styles.chip, { borderColor: on ? p.accent : p.border, backgroundColor: on ? p.accent : 'transparent' }]}>
              <Txt variant="label" style={{ color: on ? '#000' : p.text }}>{t.label}</Txt>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
