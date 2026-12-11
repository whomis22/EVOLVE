import Ionicons from '@expo/vector-icons/Ionicons';
import Body, { type Slug } from 'react-native-body-highlighter';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { MaxContentWidth, Spacing } from '@/constants/theme';
import { LIBRARY, type Exercise } from '@/data/exercises';
import { usePalette } from '@/hooks/use-palette';
import { useStore } from '@/store/store';
import { Txt, tap } from './ui';

/** Which slice of the body a tile shows, as fractions of the full figure's height. */
type Crop = { top: number; bottom: number };
const UPPER: Crop = { top: 0.05, bottom: 0.45 };
const ARMS: Crop = { top: 0.07, bottom: 0.5 };
const LEGS: Crop = { top: 0.42, bottom: 0.82 };
const HIPS: Crop = { top: 0.36, bottom: 0.7 };
const LOWER_LEGS: Crop = { top: 0.56, bottom: 0.96 };

export type MuscleTile = {
  key: string;
  label: string;
  view: 'front' | 'back';
  crop: Crop;
  /** Parts of the anatomy drawing to light up. */
  slugs: Slug[];
  /** Free Exercise DB muscle names that count as this group. */
  muscles: string[];
};

export const MUSCLE_TILES: MuscleTile[] = [
  { key: 'chest', label: 'Chest', view: 'front', crop: UPPER, slugs: ['chest'], muscles: ['chest'] },
  { key: 'biceps', label: 'Biceps', view: 'front', crop: ARMS, slugs: ['biceps'], muscles: ['biceps'] },
  { key: 'triceps', label: 'Triceps', view: 'back', crop: ARMS, slugs: ['triceps'], muscles: ['triceps'] },
  { key: 'back', label: 'Back', view: 'back', crop: UPPER, slugs: ['upper-back', 'lower-back', 'trapezius'], muscles: ['lats', 'middle back', 'lower back', 'traps'] },
  { key: 'shoulders', label: 'Shoulders', view: 'front', crop: UPPER, slugs: ['deltoids'], muscles: ['shoulders'] },
  { key: 'abs', label: 'Abs', view: 'front', crop: UPPER, slugs: ['abs', 'obliques'], muscles: ['abdominals'] },
  { key: 'quads', label: 'Quadriceps', view: 'front', crop: LEGS, slugs: ['quadriceps'], muscles: ['quadriceps'] },
  { key: 'hamstrings', label: 'Hamstrings', view: 'back', crop: LEGS, slugs: ['hamstring'], muscles: ['hamstrings'] },
  { key: 'glutes', label: 'Glutes', view: 'back', crop: HIPS, slugs: ['gluteal'], muscles: ['glutes', 'abductors'] },
  { key: 'thighs', label: 'Inner Thighs', view: 'front', crop: LEGS, slugs: ['adductors'], muscles: ['adductors'] },
  { key: 'calves', label: 'Calves', view: 'back', crop: LOWER_LEGS, slugs: ['calves'], muscles: ['calves'] },
  { key: 'forearms', label: 'Forearms', view: 'front', crop: ARMS, slugs: ['forearm'], muscles: ['forearms'] },
];

const LEVEL_ORDER = { Beginner: 0, Intermediate: 1, Advanced: 2 };

/** Exercises whose main muscle is in this group: ours first, then easiest first. */
export function exercisesFor(tile: MuscleTile): Exercise[] {
  return LIBRARY.filter((e) => e.primary?.some((m) => tile.muscles.includes(m))).sort(
    (a, b) =>
      Number(a.id.startsWith('db:')) - Number(b.id.startsWith('db:')) ||
      LEVEL_ORDER[a.difficulty] - LEVEL_ORDER[b.difficulty] ||
      a.name.localeCompare(b.name),
  );
}

const ALL_SLUGS: Slug[] = [
  'abs', 'adductors', 'ankles', 'biceps', 'calves', 'chest', 'deltoids', 'feet', 'forearm', 'gluteal', 'hamstring',
  'hands', 'hair', 'head', 'knees', 'lower-back', 'neck', 'obliques', 'quadriceps', 'tibialis', 'trapezius', 'triceps', 'upper-back',
];
// Light anatomy chart look on black, like a gym poster.
const SKIN = '#d9d9de';
const HEAD = '#b9b9c0';
const LINES = '#8d8d96';

/** One anatomy drawing cropped to a body region, with the target muscles lit up. */
export function MuscleArt({ tile, width, height }: { tile: MuscleTile; width: number; height: number }) {
  const p = usePalette();
  const { state } = useStore();
  const span = tile.crop.bottom - tile.crop.top;
  // The library draws at 200 x 400 per unit of scale.
  const fullH = height / span;
  const scale = fullH / 400;
  const fullW = 200 * scale;
  return (
    <View style={{ width, height, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', top: -tile.crop.top * fullH, left: (width - fullW) / 2 }}>
        <Body
          gender={state.profile.gender}
          side={tile.view}
          scale={scale}
          border="none"
          defaultFill={SKIN}
          defaultStroke={LINES}
          defaultStrokeWidth={1.2}
          data={ALL_SLUGS.map((slug) => ({
            slug,
            styles: {
              fill: tile.slugs.includes(slug) ? p.accent : slug === 'hair' || slug === 'head' ? HEAD : SKIN,
              stroke: tile.slugs.includes(slug) ? p.accentDim : LINES,
              strokeWidth: 1.2,
            },
          }))}
        />
      </View>
    </View>
  );
}

/** 3-column grid of anatomy tiles, like a gym chart: tap one to see its exercises. */
export function MuscleGrid({ onSelect, counts, selected }: { onSelect: (tile: MuscleTile) => void; counts?: Record<string, number>; selected?: string[] }) {
  const p = usePalette();
  const { width } = useWindowDimensions();
  const w = (Math.min(width, MaxContentWidth) - Spacing.xl * 2 - Spacing.md * 2) / 3;
  return (
    <View style={styles.grid}>
      {MUSCLE_TILES.map((tile) => (
        <Pressable
          key={tile.key}
          accessibilityRole="button"
          accessibilityLabel={tile.label}
          accessibilityState={{ selected: !!selected?.includes(tile.key) }}
          onPress={() => {
            tap();
            onSelect(tile);
          }}
          style={({ pressed }) => [{ width: w, alignItems: 'center' }, pressed && { opacity: 0.7 }]}>
          <View style={[styles.artWrap, selected?.includes(tile.key) && { borderColor: p.accent, backgroundColor: p.accentDim }]}>
            <MuscleArt tile={tile} width={w - 4} height={(w - 4) * 1.1} />
          </View>
          <Txt variant="label" align="center" color={selected?.includes(tile.key) ? 'accent' : 'primary'} style={{ marginTop: 6 }}>{tile.label}</Txt>
          {selected?.includes(tile.key) ? (
            <View style={[styles.badge, { backgroundColor: p.accent }]}>
              <Ionicons name="checkmark" size={14} color={p.onAccent} />
            </View>
          ) : null}
          {counts?.[tile.key] ? (
            <View style={[styles.badge, { backgroundColor: p.accent }]}>
              <Txt variant="caption" style={{ color: p.onAccent, fontWeight: '700' }}>{counts[tile.key]}</Txt>
            </View>
          ) : null}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md, rowGap: Spacing.lg },
  artWrap: { borderRadius: 14, borderWidth: 2, borderColor: 'transparent', overflow: 'hidden' },
  badge: { position: 'absolute', top: 4, right: 4, minWidth: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
});
