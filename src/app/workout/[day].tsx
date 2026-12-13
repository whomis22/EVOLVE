import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ExerciseThumb } from '@/components/exercise-thumb';
import { Button, Card, EmptyState, FadeIn, ProgressBar, Row, Screen, ScreenHeader, Txt, tap } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { exerciseById } from '@/data/exercises';
import { templateById } from '@/data/programs';
import { usePalette } from '@/hooks/use-palette';
import { DAY_NAMES } from '@/lib/dates';
import { toPlanExercise } from '@/lib/routines';
import { warmupFor } from '@/lib/workout-detail';
import { useStore } from '@/store/store';
import { currentWeight, estimateCalories } from '@/store/stats';
import type { DayPlan, LoggedSet, WorkoutLog } from '@/store/types';

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export default function WorkoutSession() {
  const { day, ids } = useLocalSearchParams<{ day: string; ids?: string }>();
  const { state, update } = useStore();
  const p = usePalette();
  // "r:<id>" is a saved routine; a number is a weekday plan.
  const routineId = day?.startsWith('r:') ? day.slice(2) : null;
  const routine = routineId ? state.routines.find((r) => r.id === routineId) : undefined;
  // "w:<id>" is an Explore workout, optionally with a refreshed exercise list.
  const template = day?.startsWith('w:') ? templateById(day.slice(2)) : undefined;
  const templatePlan = useMemo<DayPlan | undefined>(
    () => (template ? { name: template.name, exercises: (ids ? ids.split(',').filter((x) => exerciseById(x)) : template.exerciseIds).map(toPlanExercise) } : undefined),
    [template, ids],
  );
  const plan: DayPlan | undefined = template
    ? templatePlan
    : routineId
      ? routine
        ? { name: routine.name, exercises: routine.exercises }
        : undefined
      : state.plans[Number(day)];
  const warmup = useMemo(() => warmupFor(plan?.exercises ?? []), [plan?.exercises]);
  const [warmDone, setWarmDone] = useState<string[]>([]);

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

  const done = sets.flat().filter((s) => s.done).length;
  const exTotal = sets.length;
  const exDone = sets.filter((row) => row.length > 0 && row.every((x) => x.done)).length;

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
      if (template) return base;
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
      <ScreenHeader title={plan.name} subtitle={template ? 'Explore workout' : routineId ? 'My routine' : DAY_NAMES[Number(day)]} back right={<Txt variant="heading" color="accent">{fmt(seconds)}</Txt>} />
      <ProgressBar value={exTotal ? exDone / exTotal : 0} />
      <Txt variant="caption" color="secondary" style={{ marginTop: 6, marginBottom: Spacing.lg }}>
        {`${exDone} of ${exTotal} exercises done · tap a picture to see how`}
      </Txt>

      {warmup.length > 0 && (
        <View style={{ gap: Spacing.sm, marginBottom: Spacing.lg }}>
          <Txt variant="label" color="secondary">Warm up · optional</Txt>
          {warmup.map((ex) => {
            const on = warmDone.includes(ex.id);
            return (
              <Card key={ex.id} style={[styles.item, on && { borderColor: p.accent, opacity: 0.75 }]}>
                <Pressable accessibilityLabel={`How to do ${ex.name}`} onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: ex.id } })} style={styles.itemBody}>
                  <ExerciseThumb muscle={ex.muscle} id={ex.id} size={48} />
                  <View style={{ flex: 1 }}>
                    <Txt variant="label" numberOfLines={2} style={on ? { textDecorationLine: 'line-through' } : undefined}>{ex.name}</Txt>
                    <Txt variant="caption" color="secondary">{`${ex.defaultReps}s each side`}</Txt>
                  </View>
                </Pressable>
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={`Mark ${ex.name} done`}
                  hitSlop={10}
                  onPress={() => {
                    tap();
                    setWarmDone((w) => (on ? w.filter((x) => x !== ex.id) : [...w, ex.id]));
                  }}
                  style={[styles.check, { width: 32, height: 32, borderColor: p.accent, backgroundColor: on ? p.accent : 'transparent' }]}>
                  {on && <Ionicons name="checkmark" size={18} color={p.onAccent} />}
                </Pressable>
              </Card>
            );
          })}
        </View>
      )}

      <View style={{ gap: Spacing.md }}>
        {plan.exercises.map((pe, ei) => {
          const ex = exerciseById(pe.exerciseId);
          if (!ex) return null;
          const checked = !!sets[ei]?.length && sets[ei].every((x) => x.done);
          const secs = ex.muscle === 'Cardio' || ex.id === 'plank' || ex.id === 'jump-rope';
          return (
            <FadeIn key={`${pe.exerciseId}-${ei}`} delay={ei * 40}>
              <Card style={[styles.item, checked && { borderColor: p.accent, opacity: 0.75 }]}>
                <Pressable
                  accessibilityLabel={`How to do ${ex.name}`}
                  onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: ex.id } })}
                  style={styles.itemBody}>
                  <ExerciseThumb muscle={ex.muscle} id={ex.id} size={64} />
                  <View style={{ flex: 1 }}>
                    <Txt variant="heading" numberOfLines={2} style={checked ? { textDecorationLine: 'line-through' } : undefined}>{ex.name}</Txt>
                    <Txt variant="label" color="accent">{`${pe.sets} sets × ${pe.reps} ${secs ? 'secs' : 'reps'}`}</Txt>
                    <Txt variant="caption" color="secondary" numberOfLines={1}>{ex.targets.join(', ')}</Txt>
                  </View>
                </Pressable>
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked }}
                  accessibilityLabel={`Mark ${ex.name} done`}
                  hitSlop={10}
                  onPress={() => {
                    tap();
                    setSets((prev) => prev.map((row, i) => (i === ei ? row.map((x) => ({ ...x, done: !checked })) : row)));
                  }}
                  style={[styles.check, { borderColor: p.accent, backgroundColor: checked ? p.accent : 'transparent' }]}>
                  {checked && <Ionicons name="checkmark" size={22} color={p.onAccent} />}
                </Pressable>
              </Card>
            </FadeIn>
          );
        })}
      </View>

      {exDone === exTotal ? (
        <Button title="Finish Workout" icon="checkmark-circle" onPress={finish} style={{ marginTop: Spacing.xxl }} />
      ) : confirmEarly ? (
        <Card style={{ marginTop: Spacing.xxl, gap: Spacing.sm }}>
          <Txt variant="heading">{`Finish with ${exTotal - exDone} ${exTotal - exDone === 1 ? 'exercise' : 'exercises'} left?`}</Txt>
          <Txt variant="caption" color="secondary">{`We'll save the ${exDone} you ticked. Or keep going and finish them all.`}</Txt>
          <Row style={{ marginTop: Spacing.sm }}>
            <Button title="Keep going" size="md" onPress={() => setConfirmEarly(false)} style={{ flex: 1 }} />
            <Button title="Finish early" size="md" variant="outline" onPress={finish} style={{ flex: 1 }} />
          </Row>
        </Card>
      ) : (
        <>
          <Txt variant="label" color="secondary" align="center" style={{ marginTop: Spacing.xxl }}>
            {`Tick every exercise to finish · ${exTotal - exDone} to go`}
          </Txt>
          <Button
            title="End workout early"
            variant="ghost"
            disabled={exDone === 0}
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
  check: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginLeft: 4 },
  item: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.md },
  itemBody: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
});
