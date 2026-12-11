import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ExerciseThumb } from '@/components/exercise-thumb';
import { Button, Card, EmptyState, FadeIn, Field, Row, Screen, ScreenHeader, SectionTitle, Stepper, Txt, tap } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { EXERCISES, exerciseById } from '@/data/exercises';
import { usePalette } from '@/hooks/use-palette';
import { DAY_NAMES } from '@/lib/dates';
import { useStore } from '@/store/store';
import type { DayPlan, PlanExercise } from '@/store/types';

export default function PlanEditor() {
  const { day } = useLocalSearchParams<{ day: string }>();
  const d = Number(day);
  const { state, update } = useStore();
  const p = usePalette();
  const [adding, setAdding] = useState(false);
  const [q, setQ] = useState('');
  const plan = state.plans[d];

  if (!plan) {
    return (
      <Screen>
        <ScreenHeader title="Plan" back />
        <EmptyState icon="calendar-outline" title="Not a training day" body="Add this day to your training days first." action="Edit days" onAction={() => router.replace('/goals')} />
      </Screen>
    );
  }

  const setPlan = (fn: (p: DayPlan) => DayPlan) => update((s) => ({ ...s, plans: { ...s.plans, [d]: fn(s.plans[d]) } }));
  const setEx = (i: number, patch: Partial<PlanExercise>) =>
    setPlan((pl) => ({ ...pl, exercises: pl.exercises.map((e, j) => (j === i ? { ...e, ...patch } : e)) }));
  const remove = (i: number) => setPlan((pl) => ({ ...pl, exercises: pl.exercises.filter((_, j) => j !== i) }));
  const move = (i: number, dir: -1 | 1) =>
    setPlan((pl) => {
      const j = i + dir;
      if (j < 0 || j >= pl.exercises.length) return pl;
      const ex = [...pl.exercises];
      [ex[i], ex[j]] = [ex[j], ex[i]];
      return { ...pl, exercises: ex };
    });
  const add = (id: string) => {
    const e = exerciseById(id)!;
    setPlan((pl) => ({ ...pl, exercises: [...pl.exercises, { exerciseId: id, sets: e.defaultSets, reps: e.defaultReps, weightKg: 0 }] }));
  };

  const options = EXERCISES.filter(
    (e) => !plan.exercises.some((x) => x.exerciseId === e.id) && `${e.name} ${e.muscle}`.toLowerCase().includes(q.toLowerCase()),
  );

  return (
    <Screen>
      <ScreenHeader title={DAY_NAMES[d]} subtitle="Edit workout" back />
      <Field label="Workout name" value={plan.name} onChangeText={(t) => setPlan((pl) => ({ ...pl, name: t }))} />

      <SectionTitle title={`Exercises (${plan.exercises.length})`} />
      {plan.exercises.length === 0 && <EmptyState icon="barbell-outline" title="No exercises yet" body="Add exercises below to build this workout." />}
      <View style={{ gap: Spacing.md }}>
        {plan.exercises.map((pe, i) => {
          const e = exerciseById(pe.exerciseId);
          if (!e) return null;
          return (
            <FadeIn key={pe.exerciseId}>
              <Card>
                <Row>
                  <ExerciseThumb muscle={e.muscle} id={e.id} size={40} />
                  <Txt variant="label" style={{ flex: 1 }}>{e.name}</Txt>
                  <Pressable hitSlop={6} onPress={() => move(i, -1)} accessibilityLabel="Move up">
                    <Ionicons name="chevron-up" size={18} color={p.textSecondary} />
                  </Pressable>
                  <Pressable hitSlop={6} onPress={() => move(i, 1)} accessibilityLabel="Move down">
                    <Ionicons name="chevron-down" size={18} color={p.textSecondary} />
                  </Pressable>
                  <Pressable hitSlop={6} onPress={() => { tap(); remove(i); }} accessibilityLabel={`Remove ${e.name}`}>
                    <Ionicons name="trash-outline" size={18} color={p.danger} />
                  </Pressable>
                </Row>
                <Row style={{ justifyContent: 'space-between', marginTop: Spacing.md }}>
                  <Labeled label="Sets"><Stepper compact value={pe.sets} min={1} max={10} onChange={(v) => setEx(i, { sets: v })} /></Labeled>
                  <Labeled label="Reps"><Stepper compact value={pe.reps} min={1} max={300} onChange={(v) => setEx(i, { reps: v })} /></Labeled>
                  <Labeled label="Kg"><Stepper compact value={pe.weightKg} step={2.5} min={0} max={500} onChange={(v) => setEx(i, { weightKg: v })} /></Labeled>
                </Row>
              </Card>
            </FadeIn>
          );
        })}
      </View>

      {adding ? (
        <Card style={{ marginTop: Spacing.lg, gap: Spacing.sm }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Txt variant="heading">Add exercise</Txt>
            <Pressable onPress={() => setAdding(false)} hitSlop={8}>
              <Ionicons name="close" size={20} color={p.textSecondary} />
            </Pressable>
          </Row>
          <Field icon="search" placeholder="Search" value={q} onChangeText={setQ} />
          {options.map((e) => (
            <Pressable key={e.id} onPress={() => { tap(); add(e.id); }} style={styles.option}>
              <ExerciseThumb muscle={e.muscle} id={e.id} size={36} />
              <View style={{ flex: 1 }}>
                <Txt variant="label">{e.name}</Txt>
                <Txt variant="caption" color="secondary">{e.muscle}</Txt>
              </View>
              <Ionicons name="add-circle" size={22} color={p.accent} />
            </Pressable>
          ))}
        </Card>
      ) : (
        <Button title="Add exercise" icon="add" variant="outline" onPress={() => setAdding(true)} style={{ marginTop: Spacing.lg }} />
      )}

      <Button
        title="Start this workout"
        icon="play"
        disabled={plan.exercises.length === 0}
        onPress={() => router.push({ pathname: '/workout/[day]', params: { day: String(d) } })}
        style={{ marginTop: Spacing.md }}
      />
    </Screen>
  );
}

function Labeled({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ alignItems: 'center', gap: 4 }}>
      <Txt variant="caption" color="muted">{label}</Txt>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  option: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingVertical: 6 },
});
