import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ExerciseThumb } from '@/components/exercise-thumb';
import { Button, Card, EmptyState, FadeIn, ProgressBar, Row, Screen, ScreenHeader, Stepper, Txt, tap } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { exerciseById } from '@/data/exercises';
import { usePalette } from '@/hooks/use-palette';
import { DAY_NAMES } from '@/lib/dates';
import { useStore } from '@/store/store';
import { currentWeight, estimateCalories } from '@/store/stats';
import type { DayPlan, LoggedSet, WorkoutLog } from '@/store/types';

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export default function WorkoutSession() {
  const { day } = useLocalSearchParams<{ day: string }>();
  const { state, update } = useStore();
  const p = usePalette();
  // "r:<id>" is a saved routine; a number is a weekday plan.
  const routineId = day?.startsWith('r:') ? day.slice(2) : null;
  const routine = routineId ? state.routines.find((r) => r.id === routineId) : undefined;
  const plan: DayPlan | undefined = routineId ? (routine ? { name: routine.name, exercises: routine.exercises } : undefined) : state.plans[Number(day)];

  // Pick up where you left off if this workout was already under way.
  const resume = state.activeSession?.key === day ? state.activeSession : null;
  const [sets, setSets] = useState<LoggedSet[][]>(() => {
    const fresh = (plan?.exercises ?? []).map((e) => Array.from({ length: e.sets }, () => ({ reps: e.reps, weightKg: e.weightKg, done: false })));
    if (resume && resume.sets.length === fresh.length) return resume.sets;
    return fresh;
  });
  const [seconds, setSeconds] = useState(0);
  const [confirmEarly, setConfirmEarly] = useState(false);
  const startedAt = useRef(resume?.startedAt ?? Date.now());
  const finished = useRef(false);
  useEffect(() => {
    const tick = () => setSeconds(Math.floor((Date.now() - startedAt.current) / 1000));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  // Save ticks as you go, so leaving the screen or closing the app keeps them.
  useEffect(() => {
    if (!plan || finished.current) return;
    const any = sets.some((row) => row.some((x) => x.done));
    if (!any && !resume) return;
    update((s) => ({ ...s, activeSession: { key: day, startedAt: startedAt.current, sets } }));
  }, [sets]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!plan) {
    return (
      <Screen>
        <ScreenHeader title="Workout" back />
        <EmptyState icon="calendar-outline" title="No workout planned" body="This day has no plan. Add one from Workouts > Yours." action="Go to Workouts" onAction={() => router.replace('/workouts')} />
      </Screen>
    );
  }

  const total = sets.flat().length;
  const done = sets.flat().filter((s) => s.done).length;

  const setField = (ei: number, si: number, patch: Partial<LoggedSet>) =>
    setSets((prev) => prev.map((row, i) => (i === ei ? row.map((s, j) => (j === si ? { ...s, ...patch } : s)) : row)));

  const addSet = (ei: number) =>
    setSets((prev) => prev.map((row, i) => (i === ei ? [...row, { ...(row[row.length - 1] ?? { reps: 10, weightKg: 0 }), done: false }] : row)));

  const finish = () => {
    finished.current = true;
    const durationMin = Math.max(1, Math.round(seconds / 60));
    const log: WorkoutLog = {
      id: `${Date.now()}`,
      finishedAt: new Date().toISOString(),
      name: plan.name,
      durationMin,
      calories: estimateCalories(durationMin, currentWeight(state)),
      exercises: plan.exercises.map((e, i) => ({ exerciseId: e.exerciseId, sets: sets[i] })),
    };
    update((s) => {
      // Remember the weights used so next time starts from them.
      const remember = (list: DayPlan['exercises']) =>
        list.map((e, i) => {
          const last = sets[i]?.filter((x) => x.done).at(-1);
          return last ? { ...e, weightKg: last.weightKg, reps: last.reps } : e;
        });
      const base = { ...s, logs: [...s.logs, log], activeSession: null };
      if (routineId) {
        return { ...base, routines: s.routines.map((r) => (r.id === routineId ? { ...r, exercises: remember(r.exercises) } : r)) };
      }
      const dayPlan = s.plans[Number(day)];
      return { ...base, plans: { ...s.plans, [Number(day)]: { ...dayPlan, exercises: remember(dayPlan.exercises) } } };
    });
    router.replace({ pathname: '/complete', params: { id: log.id } });
  };

  return (
    <Screen>
      <ScreenHeader title={plan.name} subtitle={DAY_NAMES[Number(day)]} back right={<Txt variant="heading" color="accent">{fmt(seconds)}</Txt>} />
      <ProgressBar value={total ? done / total : 0} />
      <Txt variant="caption" color="secondary" style={{ marginTop: 6, marginBottom: Spacing.lg }}>
        {done} of {total} sets done
      </Txt>

      <View style={{ gap: Spacing.md }}>
        {plan.exercises.map((pe, ei) => {
          const ex = exerciseById(pe.exerciseId);
          if (!ex) return null;
          return (
            <FadeIn key={`${pe.exerciseId}-${ei}`} delay={ei * 40}>
              <Card>
                <Row style={{ marginBottom: Spacing.md }}>
                  <ExerciseThumb muscle={ex.muscle} id={ex.id} size={56} />
                  <View style={{ flex: 1 }}>
                    <Txt variant="heading">{ex.name}</Txt>
                    <Txt variant="caption" color="secondary">{ex.targets.join(', ')}</Txt>
                  </View>
                  <Pressable hitSlop={8} onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: ex.id } })}>
                    <Ionicons name="information-circle-outline" size={22} color={p.textSecondary} />
                  </Pressable>
                </Row>
                <Row style={styles.headRow}>
                  <Txt variant="caption" color="muted" style={{ width: 34 }}>SET</Txt>
                  <Txt variant="caption" color="muted" style={{ flex: 1, textAlign: 'center' }}>{ex.muscle === 'Cardio' || ex.id === 'plank' ? 'SECS' : 'REPS'}</Txt>
                  <Txt variant="caption" color="muted" style={{ flex: 1, textAlign: 'center' }}>KG</Txt>
                  <View style={{ width: 34 }} />
                </Row>
                {sets[ei]?.map((s, si) => (
                  <Row key={si} style={[styles.setRow, { opacity: s.done ? 0.6 : 1 }]}>
                    <Txt variant="label" color="secondary" style={{ width: 34 }}>{si + 1}</Txt>
                    <View style={styles.cell}>
                      <Stepper compact value={s.reps} min={1} max={300} onChange={(v) => setField(ei, si, { reps: v })} />
                    </View>
                    <View style={styles.cell}>
                      <Stepper compact value={s.weightKg} step={2.5} min={0} max={500} onChange={(v) => setField(ei, si, { weightKg: v })} />
                    </View>
                    <Pressable
                      accessibilityLabel={`Mark set ${si + 1} done`}
                      onPress={() => {
                        tap();
                        setField(ei, si, { done: !s.done });
                      }}
                      style={[styles.check, { borderColor: p.accent, backgroundColor: s.done ? p.accent : 'transparent' }]}>
                      {s.done && <Ionicons name="checkmark" size={16} color={p.onAccent} />}
                    </Pressable>
                  </Row>
                ))}
                <Pressable onPress={() => addSet(ei)} style={{ alignSelf: 'center', marginTop: Spacing.sm }} hitSlop={8}>
                  <Txt variant="label" color="accent">+ Add set</Txt>
                </Pressable>
              </Card>
            </FadeIn>
          );
        })}
      </View>

      {done === total ? (
        <Button title="Finish Workout" icon="checkmark-circle" onPress={finish} style={{ marginTop: Spacing.xxl }} />
      ) : confirmEarly ? (
        <Card style={{ marginTop: Spacing.xxl, gap: Spacing.sm }}>
          <Txt variant="heading">{`Finish with ${total - done} ${total - done === 1 ? 'set' : 'sets'} left?`}</Txt>
          <Txt variant="caption" color="secondary">We'll save the {done} sets you ticked. Or keep going and finish them all.</Txt>
          <Row style={{ marginTop: Spacing.sm }}>
            <Button title="Keep going" size="md" onPress={() => setConfirmEarly(false)} style={{ flex: 1 }} />
            <Button title="Finish early" size="md" variant="outline" onPress={finish} style={{ flex: 1 }} />
          </Row>
        </Card>
      ) : (
        <>
          <Txt variant="label" color="secondary" align="center" style={{ marginTop: Spacing.xxl }}>
            {`Tick every set to finish · ${total - done} to go`}
          </Txt>
          <Button
            title="End workout early"
            variant="ghost"
            disabled={done === 0}
            onPress={() => setConfirmEarly(true)}
            style={{ marginTop: Spacing.sm }}
          />
          {!resume && done === 0 ? null : (
            <Button
              title="Discard this workout"
              variant="ghost"
              onPress={() => {
                finished.current = true;
                update((s) => ({ ...s, activeSession: null }));
                router.back();
              }}
            />
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headRow: { marginBottom: 4 },
  setRow: { paddingVertical: 6 },
  cell: { flex: 1, alignItems: 'center' },
  check: { width: 30, height: 30, borderRadius: 15, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', marginLeft: 4 },
});
