import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Radius } from '@/constants/theme';
import { exerciseById, exerciseImages, MUSCLE_ICONS, type MuscleGroup } from '@/data/exercises';
import { usePalette } from '@/hooks/use-palette';
import type { IconName } from './ui';

/**
 * Exercise picture: the start-position photo when the exercise has one, or a
 * themed tile with an icon while it loads or if there is none.
 */
export function ExerciseThumb({
  muscle,
  id,
  size = 56,
  rounded = Radius.md,
}: {
  muscle: MuscleGroup;
  /** Exercise id, to show its photo. */
  id?: string;
  size?: number | '100%';
  rounded?: number;
}) {
  const p = usePalette();
  const img = id ? exerciseImages(exerciseById(id))[0] : undefined;
  return (
    <View style={[styles.wrap, { width: size, height: size === '100%' ? '100%' : size, borderRadius: rounded }]}>
      <LinearGradient colors={[p.accentDim, '#0B0B0D']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <Ionicons name={MUSCLE_ICONS[muscle] as IconName} size={typeof size === 'number' ? size * 0.42 : 34} color={p.accent} />
      {img ? <Image source={{ uri: img }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} cachePolicy="disk" /> : null}
    </View>
  );
}

/** Start and end photos shown in turn, so you can see the movement. */
export function ExerciseDemo({ id, height = 240 }: { id: string; height?: number }) {
  const p = usePalette();
  const imgs = exerciseImages(exerciseById(id));
  const [i, setI] = useState(0);
  useEffect(() => {
    if (imgs.length < 2) return;
    const t = setInterval(() => setI((n) => (n + 1) % imgs.length), 1100);
    return () => clearInterval(t);
  }, [imgs.length]);
  if (!imgs.length) return null;
  return (
    <View style={[styles.demo, { height, backgroundColor: '#fff', borderColor: p.border }]}>
      {imgs.map((u, n) => (
        <Image key={u} source={{ uri: u }} style={[StyleSheet.absoluteFill, { opacity: n === i ? 1 : 0 }]} contentFit="contain" cachePolicy="disk" />
      ))}
      <View style={[styles.step, { backgroundColor: p.accent }]}>
        <Ionicons name="play" size={10} color={p.onAccent} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  demo: { borderRadius: Radius.xl, overflow: 'hidden', borderWidth: 1 },
  step: { position: 'absolute', right: 10, bottom: 10, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
});
