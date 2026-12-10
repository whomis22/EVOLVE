import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { BarChart, LineChart, ProgressRing } from '@/components/charts';
import {
  Button,
  Card,
  EmptyState,
  FadeIn,
  IconButton,
  ProgressBar,
  Row,
  Screen,
  ScreenHeader,
  SectionTitle,
  SourceBadge,
  Txt,
  tap,
} from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { DAY_SHORT, dayKey, formatShortDate, fromKey, lastNDays, weekdayIndex } from '@/lib/dates';
import { useStore } from '@/store/store';
import { currentWeight, sortedWeights } from '@/store/stats';

const fmtSleep = (min: number) => `${Math.floor(min / 60)}h ${min % 60}m`;

export default function HealthScreen() {
  const { state, update } = useStore();
  const p = usePalette();
  const { width } = useWindowDimensions();
  const contentW = Math.min(width, MaxContentWidth) - Spacing.xl * 2;
  const today = dayKey();
  const { health, logs, profile } = state;

  const hr = [...health.heartRate].sort((a, b) => a.date.localeCompare(b.date)).at(-1) ?? null;
  const steps = health.steps[today] ?? null;
  const workoutCalories = logs.filter((l) => dayKey(new Date(l.finishedAt)) === today).reduce((s, l) => s + l.calories, 0);
  const water = health.water[today] ?? 0;
  const lastSleep = health.sleep[today] ?? health.sleep[lastNDays(2)[0]] ?? null;
  const weight = currentWeight(state);
  const weights = sortedWeights(state);
  const week = lastNDays(7);
  const weekSteps = week.map((k) => health.steps[k]?.value ?? 0);
  const weekWorkouts = logs.filter((l) => week.includes(dayKey(new Date(l.finishedAt))));
  const weekWater = week.map((k) => health.water[k] ?? 0);
  const sleepDays = week.map((k) => health.sleep[k]?.value).filter((v): v is number => v != null);
  const avgSleep = sleepDays.length ? Math.round(sleepDays.reduce((a, b) => a + b, 0) / sleepDays.length) : null;

  const addWater = (ml: number) =>
    update((s) => ({
      ...s,
      health: { ...s.health, water: { ...s.health.water, [today]: Math.max(0, (s.health.water[today] ?? 0) + ml) } },
    }));

  return (
    <Screen tabs>
      <ScreenHeader title="Health" right={<IconButton name="add" label="Log health data" onPress={() => router.push('/log')} />} />

      <FadeIn>
        <Row gap={Spacing.sm}>
          <TopCard icon="heart" value={hr ? `${hr.value}` : '—'} unit={hr ? 'bpm' : ''} label="Heart Rate" source={hr?.source ?? null} onPress={() => router.push({ pathname: '/log', params: { kind: 'heart' } })} />
          <TopCard icon="footsteps" value={steps ? steps.value.toLocaleString() : '—'} label="Steps" source={steps?.source ?? null} onPress={() => router.push({ pathname: '/log', params: { kind: 'steps' } })} />
          <TopCard icon="flame" value={workoutCalories ? String(workoutCalories) : '—'} label="Calories" source={workoutCalories ? 'manual' : null} />
        </Row>
      </FadeIn>

      <FadeIn delay={80}>
        <SectionTitle title="Today's Activity" />
        <Card>
          <Row gap={Spacing.lg}>
            <ProgressRing size={104} progress={(steps?.value ?? 0) / health.goals.steps}>
              <Txt variant="stat">{Math.round(((steps?.value ?? 0) / health.goals.steps) * 100)}%</Txt>
            </ProgressRing>
            <View style={{ flex: 1 }}>
              <Txt variant="stat">
                {(steps?.value ?? 0).toLocaleString()}
                <Txt variant="label" color="secondary">{` / ${health.goals.steps.toLocaleString()}`}</Txt>
              </Txt>
              <Txt variant="caption" color="secondary" style={{ marginBottom: Spacing.sm }}>Steps · last 7 days</Txt>
              <BarChart data={weekSteps} width={contentW - 104 - Spacing.lg - Spacing.lg * 2} height={64} labels={week.map((k) => DAY_SHORT[weekdayIndex(fromKey(k))].charAt(0))} />
            </View>
          </Row>
        </Card>
      </FadeIn>

      <FadeIn delay={140}>
        <SectionTitle title="Your Stats" />
        <View style={styles.grid}>
          <StatCell icon="scale" value={weight != null ? `${weight} kg` : '—'} label="Weight" onPress={() => router.push({ pathname: '/log', params: { kind: 'weight' } })} />
          <StatCell icon="resize" value={profile.heightCm ? `${profile.heightCm} cm` : '—'} label="Height" onPress={() => router.push('/edit-profile')} />
          <StatCell icon="water" value={`${(water / 1000).toFixed(1)} L`} label="Water" onPress={() => addWater(250)} />
          <StatCell icon="moon" value={lastSleep ? fmtSleep(lastSleep.value) : '—'} label="Sleep" onPress={() => router.push({ pathname: '/log', params: { kind: 'sleep' } })} />
        </View>
      </FadeIn>

      <FadeIn delay={180}>
        <SectionTitle title="Water" />
        <Card>
          <Row style={{ justifyContent: 'space-between' }}>
            <Txt variant="heading">{water} ml</Txt>
            <Txt variant="caption" color="secondary">Goal {health.goals.waterMl} ml</Txt>
          </Row>
          <ProgressBar value={water / health.goals.waterMl} style={{ marginVertical: Spacing.md }} />
          <Row>
            <Button title="+250 ml" size="md" variant="outline" onPress={() => addWater(250)} style={{ flex: 1 }} />
            <Button title="+500 ml" size="md" variant="outline" onPress={() => addWater(500)} style={{ flex: 1 }} />
            <IconButton name="remove" label="Remove 250 ml" onPress={() => addWater(-250)} />
          </Row>
        </Card>
      </FadeIn>

      <FadeIn delay={220}>
        <SectionTitle title="Weight History" action="Log" onAction={() => router.push({ pathname: '/log', params: { kind: 'weight' } })} />
        <Card>
          {weights.length < 2 ? (
            <EmptyState icon="trending-down" title="Not enough data yet" body="Log your weight on two or more days to see your trend." action="Log weight" onAction={() => router.push({ pathname: '/log', params: { kind: 'weight' } })} />
          ) : (
            <LineChart data={weights.slice(-30).map((w) => w.value)} labels={weights.slice(-30).map((w) => formatShortDate(w.date))} width={contentW - Spacing.lg * 2} unit=" kg" />
          )}
        </Card>
      </FadeIn>

      <FadeIn delay={260}>
        <SectionTitle title="This Week" />
        <Card style={{ gap: Spacing.md }}>
          <SummaryLine icon="barbell" label="Workouts" value={`${weekWorkouts.length}`} />
          <SummaryLine icon="time" label="Training time" value={`${weekWorkouts.reduce((s, l) => s + l.durationMin, 0)} min`} />
          <SummaryLine icon="footsteps" label="Daily movement (avg steps)" value={weekSteps.some(Boolean) ? Math.round(weekSteps.reduce((a, b) => a + b, 0) / weekSteps.filter(Boolean).length).toLocaleString() : '—'} />
          <SummaryLine icon="water" label="Avg water" value={`${(weekWater.reduce((a, b) => a + b, 0) / 7 / 1000).toFixed(1)} L`} />
          <SummaryLine icon="moon" label="Avg sleep" value={avgSleep ? fmtSleep(avgSleep) : '—'} />
        </Card>
      </FadeIn>

      <FadeIn delay={300}>
        <SectionTitle title="Health Goals" action="Edit" onAction={() => router.push({ pathname: '/log', params: { kind: 'goals' } })} />
        <Card style={{ gap: Spacing.md }}>
          <SummaryLine icon="footsteps" label="Steps" value={health.goals.steps.toLocaleString()} />
          <SummaryLine icon="water" label="Water" value={`${health.goals.waterMl} ml`} />
          <SummaryLine icon="moon" label="Sleep" value={fmtSleep(health.goals.sleepMin)} />
        </Card>
      </FadeIn>

      <FadeIn delay={340}>
        <Card style={{ marginTop: Spacing.xl }} onPress={() => router.push('/settings')}>
          <Row>
            <Ionicons name="heart-circle" size={28} color={health.appleHealthConnected ? p.success : p.textSecondary} />
            <View style={{ flex: 1 }}>
              <Txt variant="label">Apple Health</Txt>
              <Txt variant="caption" color="secondary">
                {health.appleHealthConnected ? 'Connected. Synced readings are marked Apple Health.' : 'Not connected. All readings here are entered by you.'}
              </Txt>
            </View>
            <Ionicons name="chevron-forward" size={16} color={p.textMuted} />
          </Row>
        </Card>
      </FadeIn>
    </Screen>
  );
}

function TopCard({
  icon,
  value,
  unit,
  label,
  source,
  onPress,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  value: string;
  unit?: string;
  label: string;
  source: 'manual' | 'apple-health' | null;
  onPress?: () => void;
}) {
  const p = usePalette();
  return (
    <Card style={styles.top} onPress={onPress}>
      <Ionicons name={icon} size={22} color={p.accent} />
      <Txt variant="heading" align="center">
        {value}
        {unit ? <Txt variant="caption" color="secondary">{` ${unit}`}</Txt> : null}
      </Txt>
      <Txt variant="caption" color="secondary">{label}</Txt>
      <SourceBadge source={source} />
    </Card>
  );
}

function StatCell({ icon, value, label, onPress }: { icon: React.ComponentProps<typeof Ionicons>['name']; value: string; label: string; onPress: () => void }) {
  const p = usePalette();
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [styles.cell, { backgroundColor: p.card, borderColor: p.border }, pressed && { opacity: 0.7 }]}>
      <Ionicons name={icon} size={18} color={p.accent} />
      <Txt variant="heading">{value}</Txt>
      <Txt variant="caption" color="secondary">{label}</Txt>
    </Pressable>
  );
}

function SummaryLine({ icon, label, value }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; value: string }) {
  const p = usePalette();
  return (
    <Row>
      <Ionicons name={icon} size={16} color={p.accent} />
      <Txt variant="label" color="secondary" style={{ flex: 1 }}>{label}</Txt>
      <Txt variant="label">{value}</Txt>
    </Row>
  );
}

const styles = StyleSheet.create({
  top: { flex: 1, alignItems: 'center', gap: 4, paddingHorizontal: 6, paddingVertical: Spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  cell: { width: '48.5%', flexGrow: 1, alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: 18, paddingVertical: Spacing.lg },
});
