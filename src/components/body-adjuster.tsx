import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { MaxContentWidth, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import type { BodyShape, Gender } from '@/store/types';
import { DottedBody } from './dotted-body';

/** Artwork is 700 x 1416: keep that ratio so the head and feet always show. */
const RATIO = 700 / 1416;

/** Big glowing figure, shown whole from head to feet. */
export function BodyAdjuster({ gender, shape }: { gender: Gender; shape: BodyShape; onChange?: (s: BodyShape) => void }) {
  const p = usePalette();
  const { width, height } = useWindowDimensions();
  const maxW = Math.min(width, MaxContentWidth) - Spacing.xl * 2;
  const h = Math.min(height * 0.52, maxW / RATIO);
  const w = h * RATIO;
  return (
    <View style={styles.row}>
      <DottedBody gender={gender} shape={shape} color={p.accent} width={w} height={h} density={3200} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { alignItems: 'center' },
});
