import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { Radius } from '@/constants/theme';
import { MUSCLE_ICONS, type MuscleGroup } from '@/data/exercises';
import { usePalette } from '@/hooks/use-palette';
import type { IconName } from './ui';

/**
 * Exercise artwork. Shows a themed tile until real exercise photos or demo videos
 * are added (source still to be decided).
 */
export function ExerciseThumb({ muscle, size = 56, rounded = Radius.md }: { muscle: MuscleGroup; size?: number | '100%'; rounded?: number }) {
  const p = usePalette();
  return (
    <View style={[styles.wrap, { width: size, height: size === '100%' ? '100%' : size, borderRadius: rounded }]}>
      <LinearGradient colors={[p.accentDim, '#0B0B0D']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <Ionicons name={MUSCLE_ICONS[muscle] as IconName} size={typeof size === 'number' ? size * 0.42 : 34} color={p.accent} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
});
