import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInUp, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DottedBody } from '@/components/dotted-body';
import { Button, Row, Txt } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { dreamShapeFrom } from '@/lib/body';
import { useStore } from '@/store/store';
import { POINTS_PER_SET, POINTS_PER_WORKOUT } from '@/store/stats';

export default function CompleteScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { state } = useStore();
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { profile } = state;
  const log = state.logs.find((l) => l.id === id) ?? state.logs.at(-1);
  const setsDone = log?.exercises.reduce((s, e) => s + e.sets.filter((x) => x.done).length, 0) ?? 0;
  const totalSets = log?.exercises.reduce((s, e) => s + e.sets.length, 0) ?? 0;
  const allDone = totalSets > 0 && setsDone === totalSets;
  const points = log ? POINTS_PER_WORKOUT + setsDone * POINTS_PER_SET : 0;

  useEffect(() => {
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }, []);

  // Keep the artwork's own shape (700 x 1416) so the whole figure shows, head to feet.
  const figH = Math.min(height * 0.5, (Math.min(width, MaxContentWidth) - 40) / (700 / 1416));
  const figW = figH * (700 / 1416);
  const shape = profile.dreamShape ?? dreamShapeFrom(profile.gender, profile.heightCm, profile.dreamWeightKg, profile.goal);

  return (
    <View style={[styles.root, { backgroundColor: p.background, paddingTop: insets.top, paddingBottom: insets.bottom + Spacing.xl }]}>
      <Animated.View entering={FadeIn.duration(900)} style={{ marginTop: Spacing.xl }}>
        <DottedBody
          gender={profile.gender}
          shape={{ ...shape, muscle: Math.max(shape.muscle, 0.6) }}
          color={p.accent}
          width={figW}
          height={figH}
          density={3400}
          pose="flex"
          aura={140}
          sway={0.25}
          floor={false}
        />
      </Animated.View>

      <View style={styles.bottom}>
        <Animated.View entering={ZoomIn.springify().delay(350)} style={[styles.check, { borderColor: p.accent, shadowColor: p.accent }]}>
          <Ionicons name="checkmark" size={30} color={p.accent} />
        </Animated.View>
        <Animated.View entering={FadeInUp.delay(500)} style={{ alignItems: 'center' }}>
          <Txt variant="display" style={{ marginTop: Spacing.md }}>{allDone ? 'YOU DID IT!' : 'WORKOUT SAVED'}</Txt>
          <Txt variant="body" color="secondary">{allDone ? 'Every set done' : `${setsDone} of ${totalSets} sets done. Finish them all next time!`}</Txt>
          {log ? (
            <Row gap={Spacing.xl} style={{ marginTop: Spacing.lg }}>
              <Mini value={`${log.durationMin} min`} label="Time" />
              <Mini value={String(setsDone)} label="Sets" />
              <Mini value={`+${points}`} label="Points" />
            </Row>
          ) : null}
        </Animated.View>
        <Animated.View entering={FadeInUp.delay(700)} style={{ alignSelf: 'stretch' }}>
          <Button title="Continue" trailingIcon="chevron-forward" onPress={() => router.replace('/')} style={{ marginTop: Spacing.xl }} />
        </Animated.View>
      </View>
    </View>
  );
}

function Mini({ value, label }: { value: string; label: string }) {
  return (
    <View style={{ alignItems: 'center' }}>
      <Txt variant="heading">{value}</Txt>
      <Txt variant="caption" color="secondary">{label}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'space-between' },
  bottom: { alignItems: 'center', width: '100%', maxWidth: MaxContentWidth, paddingHorizontal: Spacing.xl },
  check: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.9,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 0 },
    marginTop: Spacing.md,
  },
});
