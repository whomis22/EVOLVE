import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Logo } from '@/components/brand';
import { DottedBody } from '@/components/dotted-body';
import { Button, Card, FadeIn, Row, Screen, Txt } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { currentShapeFrom, dreamShapeFrom } from '@/lib/body';
import { DAY_NAMES, weekdayIndex } from '@/lib/dates';
import { nextPlannedDay } from '@/lib/plan';
import { useStore } from '@/store/store';
import { currentWeight, workoutStreak, workoutsThisWeek } from '@/store/stats';

export default function HomeScreen() {
  const { state } = useStore();
  const p = usePalette();
  const { width } = useWindowDimensions();
  const { profile, logs, plans } = state;

  const contentW = Math.min(width, MaxContentWidth) - Spacing.xl * 2;
  const figW = (contentW - 28) / 2;
  const figH = figW * 2.05;

  const current = profile.currentShape ?? currentShapeFrom(profile.gender, profile.heightCm, profile.currentWeightKg);
  const dream = profile.dreamShape ?? dreamShapeFrom(profile.gender, profile.heightCm, profile.dreamWeightKg, profile.goal);
  const weight = currentWeight(state);
  const streak = workoutStreak(logs);
  const thisWeek = workoutsThisWeek(logs);
  const weeklyGoal = Math.max(1, profile.trainingDays.length);
  const nextDay = nextPlannedDay(plans);

  const start = () => {
    if (nextDay == null) router.push('/workouts');
    else router.push({ pathname: '/workout/[day]', params: { day: String(nextDay) } });
  };

  return (
    <Screen tabs>
      <Row style={{ justifyContent: 'space-between', marginBottom: Spacing.xl }}>
        <Logo />
        <Pressable
          accessibilityLabel="Open profile"
          onPress={() => router.push('/profile')}
          style={[styles.avatar, { borderColor: p.accent, backgroundColor: p.accentDim }]}>
          <Txt variant="label" color="accent">
            {(profile.name || 'U').trim().charAt(0).toUpperCase()}
          </Txt>
        </Pressable>
      </Row>

      <FadeIn>
        <Row gap={0} style={{ justifyContent: 'space-between' }}>
          <View style={styles.figCol}>
            <Txt variant="label" color="secondary">Your Body</Txt>
            <Txt variant="heading">{weight != null ? `${weight} kg` : '— kg'}</Txt>
          </View>
          <View style={{ width: 28 }} />
          <View style={styles.figCol}>
            <Txt variant="label" color="secondary">Dream Body</Txt>
            <Txt variant="heading">{profile.dreamWeightKg != null ? `${profile.dreamWeightKg} kg` : '— kg'}</Txt>
          </View>
        </Row>
        <Row gap={0} style={{ alignItems: 'center', marginTop: Spacing.sm }}>
          <DottedBody gender={profile.gender} shape={current} color={p.accent} width={figW} height={figH} density={3400} />
          <View style={styles.arrow}>
            <Ionicons name="arrow-forward" size={22} color={p.accent} />
          </View>
          <DottedBody gender={profile.gender} shape={dream} color={p.accent} width={figW} height={figH} density={3400} sway={0.15} />
        </Row>
        <Row style={{ justifyContent: 'center', marginTop: Spacing.xs }}>
          <Pressable onPress={() => router.push('/scan')} hitSlop={8}>
            <Row gap={6}>
              <Ionicons name="scan" size={14} color={p.textSecondary} />
              <Txt variant="caption" color="secondary">
                {profile.scanned ? 'Drag to rotate · Rescan body' : 'Drag to rotate · Scan your body'}
              </Txt>
            </Row>
          </Pressable>
        </Row>
      </FadeIn>

      <FadeIn delay={120}>
        <Card style={{ marginTop: Spacing.xl }}>
          <Row gap={0}>
            <Metric icon="flame" label="Workout Streak" value={`${streak} ${streak === 1 ? 'day' : 'days'}`} />
            <View style={[styles.divider, { backgroundColor: p.border }]} />
            <Metric icon="locate" label="Weekly Goal" value={`${thisWeek} / ${weeklyGoal}`} />
            <View style={[styles.divider, { backgroundColor: p.border }]} />
            <Metric icon="checkmark-done" label="Completed" value={String(logs.length)} />
          </Row>
        </Card>
      </FadeIn>

      <FadeIn delay={200}>
        <Button
          title="Start Workout"
          trailingIcon="chevron-forward"
          onPress={start}
          style={{ marginTop: Spacing.xl }}
        />
        {nextDay != null && (
          <Txt variant="caption" color="muted" align="center" style={{ marginTop: Spacing.sm }}>
            {nextDay === weekdayIndex() ? 'Today' : DAY_NAMES[nextDay]} · {plans[nextDay]?.name}
          </Txt>
        )}
      </FadeIn>
    </Screen>
  );
}

function Metric({ icon, label, value }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; value: string }) {
  const p = usePalette();
  return (
    <Row gap={8} style={{ flex: 1, justifyContent: 'center' }}>
      <Ionicons name={icon} size={20} color={p.accent} />
      <View>
        <Txt variant="caption" color="secondary">{label}</Txt>
        <Txt variant="heading">{value}</Txt>
      </View>
    </Row>
  );
}

const styles = StyleSheet.create({
  avatar: { width: 38, height: 38, borderRadius: 19, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  figCol: { flex: 1, alignItems: 'center' },
  arrow: { width: 28, alignItems: 'center' },
  divider: { width: 1, height: 34, marginHorizontal: 4 },
});
