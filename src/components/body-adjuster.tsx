import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { MaxContentWidth, Spacing } from '@/constants/theme';
import type { BodyShape, Gender } from '@/store/types';
import { YourBody } from './your-body';

/** Artwork is 700 x 1416: keep that ratio so the head and feet always show. */
const RATIO = 700 / 1416;

/** Big glowing figure, shown whole from head to feet. */
export function BodyAdjuster({ shape, kind = 'current' }: { gender: Gender; shape: BodyShape; kind?: 'current' | 'dream'; onChange?: (s: BodyShape) => void }) {
  const { width, height } = useWindowDimensions();
  const maxW = Math.min(width, MaxContentWidth) - Spacing.xl * 2;
  const h = Math.min(height * 0.52, maxW / RATIO);
  const w = h * RATIO;
  return (
    <View style={styles.row}>
      <YourBody kind={kind} shape={shape} width={w} height={h} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { alignItems: 'center' },
});
