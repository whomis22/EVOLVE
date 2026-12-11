import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { ExerciseThumb } from '@/components/exercise-thumb';
import { MUSCLE_TILES } from '@/components/muscle-grid';
import { Button, Card, FadeIn, Row, Screen, ScreenHeader, SectionTitle, Txt, tap } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { exerciseById } from '@/data/exercises';
import { usePalette } from '@/hooks/use-palette';
import { DAY_NAMES, DAY_SHORT } from '@/lib/dates';
import { makeWeekPlan, type WeekPlan } from '@/lib/planner';
import { useStore } from '@/store/store';

/**
 * Step 2 of building a week: the routine for every training day, made from the
 * muscles picked on the grid. Accepting it turns each day into a checklist.
 */
export default function PlanWeekScreen() {
  const { muscles: musclesParam } = useLocalSearchParams<{ muscles?: string }>();
  const muscles = (musclesParam ?? '').split(',').filter((m) => MUSCLE_TILES.some((t) => t.key === m));
  const { state, update } = useStore();
  const p = usePalette();
  const { profile } = state;
  const [days, setDays] = useState<number[]>(profile.trainingDays.length ? profile.trainingDays : [0, 2, 4]);
  const [plan, setPlan] = useState<WeekPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const run = useRef(0);
  const variant = useRef(0);

  const build = useCallback(async () => {
    const id = ++run.current;
    setLoading(true);
    const result = await makeWeekPlan({
      muscles,
      days,
      goal: profile.goal,
      level: profile.level,
      gender: profile.gender,
      heightCm: profile.heightCm,
      currentWeightKg: profile.currentWeightKg,
      dreamWeightKg: profile.dreamWeightKg,
      variant: variant.current,
    });
    if (id !== run.current) return;
    setPlan(result);
    setLoading(false);
  }, [musclesParam, days.join(','), profile.goal, profile.level]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (days.length) build();
  }, [build, days.length]);

  const accept = () => {
    if (!plan) return;
    update((s) => ({
      ...s,
      profile: { ...s.profile, trainingDays: [...days].sort((a, b) => a - b) },
      plans: Object.fromEntries(plan.days.map((d) => [d.day, d.plan])),
      activeSession: null,
    }));
    router.replace({ pathname: '/workouts', params: { tab: 'yours' } });
  };

  return (
    <Screen>
      <ScreenHeader title="Your week" subtitle={muscles.map((m) => MUSCLE_TILES.find((t) => t.key === m)?.label).join(' · ')} back />

      <Txt variant="label" color="secondary" style={{ marginBottom: Spacing.sm }}>Training days</Txt>
      <Row gap={Spacing.sm} style={{ flexWrap: 'wrap' }}>
        {DAY_SHORT.map((label, d) => {
          const on = days.includes(d);
          return (
            <Pressable
              key={d}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => {
                tap();
                setDays((x) => (on ? x.filter((y) => y !== d) : [...x, d]));
              }}
              style={[styles.day, { borderColor: on ? p.accent : p.border, backgroundColor: on ? p.accentDim : p.card }]}>
              <Txt variant="label" color={on ? 'accent' : 'secondary'}>{label}</Txt>
            </Pressable>
          );
        })}
      </Row>

      {days.length === 0 ? (
        <Card style={{ marginTop: Spacing.xl }}>
          <Txt variant="label" color="secondary">Pick at least one day to train.</Txt>
        </Card>
      ) : loading || !plan ? (
        <Card style={{ marginTop: Spacing.xl, alignItems: 'center', gap: Spacing.md, paddingVertical: Spacing.xxl }}>
          <ActivityIndicator color={p.accent} />
          <Txt variant="label" align="center">Building your routine…</Txt>
          <Txt variant="caption" color="secondary" align="center">Matching your muscles, goal and dream body to your training days.</Txt>
        </Card>
      ) : (
        <FadeIn>
          <Card style={{ marginTop: Spacing.xl, borderColor: p.accent }}>
            <Row gap={Spacing.sm}>
              <Ionicons name="sparkles" size={18} color={p.accent} />
              <Txt variant="label" color="accent">{plan.source === 'ai' ? 'Made for you by AI' : 'Made for you'}</Txt>
            </Row>
            <Txt variant="body" style={{ marginTop: Spacing.sm }}>{plan.summary}</Txt>
          </Card>

          {plan.days.map((d) => (
            <View key={d.day}>
              <SectionTitle title={DAY_NAMES[d.day]} />
              <Card style={{ gap: Spacing.md }}>
                <View>
                  <Txt variant="heading">{d.plan.name}</Txt>
                  <Txt variant="caption" color="secondary">{d.focus}</Txt>
                </View>
                {d.plan.exercises.map((pe, i) => {
                  const e = exerciseById(pe.exerciseId);
                  if (!e) return null;
                  return (
                    <Pressable key={`${pe.exerciseId}-${i}`} onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: e.id } })} style={styles.row}>
                      <ExerciseThumb muscle={e.muscle} id={e.id} size={48} />
                      <View style={{ flex: 1 }}>
                        <Txt variant="label" numberOfLines={2}>{e.name}</Txt>
                        <Txt variant="caption" color="secondary">{`${pe.sets} sets × ${pe.reps}${e.id === 'jump-rope' || e.id === 'plank' ? ' secs' : ' reps'}`}</Txt>
                      </View>
                      <Ionicons name="chevron-forward" size={16} color={p.textMuted} />
                    </Pressable>
                  );
                })}
              </Card>
            </View>
          ))}

          <Button title="Use this routine" icon="checkmark-circle" onPress={accept} style={{ marginTop: Spacing.xxl }} />
          <Button title="Make a different one" variant="ghost" icon="refresh" onPress={() => {
              variant.current += 1;
              build();
            }}
            style={{ marginTop: Spacing.sm }} />
          <Txt variant="caption" color="muted" align="center" style={{ marginTop: Spacing.sm }}>
            This replaces your current weekly plan. Check with a professional if you have an injury or health condition.
          </Txt>
        </FadeIn>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  day: { borderWidth: 1, borderRadius: Radius.pill, paddingHorizontal: 14, paddingVertical: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
});
