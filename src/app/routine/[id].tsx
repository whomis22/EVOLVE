import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ExerciseThumb } from '@/components/exercise-thumb';
import { MUSCLE_TILES } from '@/components/muscle-grid';
import { Button, Card, EmptyState, FadeIn, Field, Row, Screen, ScreenHeader, SectionTitle, Stepper, Txt, tap } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { exerciseById, LIBRARY } from '@/data/exercises';
import { usePalette } from '@/hooks/use-palette';
import { newRoutineId, routineMinutes, toPlanExercise, useRoutineDraft } from '@/lib/routines';
import { useStore } from '@/store/store';
import type { PlanExercise } from '@/store/types';

/** "Chest & Triceps" from the muscles the exercises work most. */
function suggestName(list: PlanExercise[]) {
  const score = new Map<string, number>();
  for (const pe of list) {
    const e = exerciseById(pe.exerciseId);
    for (const t of MUSCLE_TILES) if (e?.primary?.some((m) => t.muscles.includes(m))) score.set(t.label, (score.get(t.label) ?? 0) + 1);
  }
  const top = [...score.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => k);
  return top.length ? `${top.join(' & ')} Day` : 'My Workout';
}

/**
 * One screen for a new routine (id "new", built from the picked exercises) and
 * for a saved one. Saved routines are edited in place.
 */
export default function RoutineScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';
  const { state, update } = useStore();
  const draft = useRoutineDraft();
  const p = usePalette();
  const saved = state.routines.find((r) => r.id === id);

  // A new routine lives in local state until it is saved.
  const [local, setLocal] = useState<PlanExercise[]>(() => draft.ids.map(toPlanExercise));
  const [name, setName] = useState(() => (isNew ? suggestName(draft.ids.map(toPlanExercise)) : saved?.name ?? ''));
  const [adding, setAdding] = useState(false);
  const [q, setQ] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const exercises = isNew ? local : saved?.exercises ?? [];
  const setExercises = (fn: (l: PlanExercise[]) => PlanExercise[]) => {
    if (isNew) setLocal(fn);
    else update((s) => ({ ...s, routines: s.routines.map((r) => (r.id === id ? { ...r, exercises: fn(r.exercises) } : r)) }));
  };
  const setNameEverywhere = (t: string) => {
    setName(t);
    if (!isNew) update((s) => ({ ...s, routines: s.routines.map((r) => (r.id === id ? { ...r, name: t } : r)) }));
  };

  const options = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return [];
    return LIBRARY.filter((e) => !exercises.some((x) => x.exerciseId === e.id) && `${e.name} ${e.targets.join(' ')}`.toLowerCase().includes(term)).slice(0, 20);
  }, [q, exercises]);

  if (!isNew && !saved) {
    return (
      <Screen>
        <ScreenHeader title="Routine" back />
        <EmptyState icon="alert-circle" title="Routine not found" body="It may have been deleted." action="Back to Workouts" onAction={() => router.replace('/workouts')} />
      </Screen>
    );
  }

  const save = () => {
    const rid = newRoutineId();
    update((s) => ({
      ...s,
      routineDraft: [],
      routines: [{ id: rid, name: name.trim() || 'My Workout', createdAt: new Date().toISOString(), exercises: local }, ...s.routines],
    }));
    router.replace({ pathname: '/routine/[id]', params: { id: rid } });
  };

  const move = (i: number, dir: -1 | 1) =>
    setExercises((l) => {
      const j = i + dir;
      if (j < 0 || j >= l.length) return l;
      const next = [...l];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  const totalSets = exercises.reduce((s, e) => s + e.sets, 0);
  const inProgress = !isNew && state.activeSession?.key === `r:${id}`;

  return (
    <Screen>
      <ScreenHeader title={isNew ? 'New routine' : saved!.name} subtitle={`${exercises.length} exercises · ${totalSets} sets · ${routineMinutes({ exercises })} min`} back />
      <Field label="Routine name" value={name} onChangeText={setNameEverywhere} placeholder="e.g. Glute Day" />

      <SectionTitle title="Exercises" action={adding ? undefined : 'Add more'} onAction={() => setAdding(true)} />
      {adding && (
        <Card style={{ gap: Spacing.sm, marginBottom: Spacing.md }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Txt variant="heading">Add exercise</Txt>
            <Pressable onPress={() => setAdding(false)} hitSlop={8} accessibilityLabel="Close">
              <Ionicons name="close" size={20} color={p.textSecondary} />
            </Pressable>
          </Row>
          <Field icon="search" placeholder="Search 800+ exercises" value={q} onChangeText={setQ} autoFocus />
          {options.map((e) => (
            <Pressable
              key={e.id}
              onPress={() => {
                tap();
                setExercises((l) => [...l, toPlanExercise(e.id)]);
              }}
              style={styles.option}>
              <ExerciseThumb muscle={e.muscle} id={e.id} size={44} />
              <View style={{ flex: 1 }}>
                <Txt variant="label">{e.name}</Txt>
                <Txt variant="caption" color="secondary">{e.targets.join(', ')}</Txt>
              </View>
              <Ionicons name="add-circle" size={24} color={p.accent} />
            </Pressable>
          ))}
        </Card>
      )}

      {exercises.length === 0 ? (
        <EmptyState icon="barbell-outline" title="No exercises yet" body="Pick exercises from the muscle grid, or search with Add more." action="Open muscle grid" onAction={() => router.replace('/workouts')} />
      ) : (
        <View style={{ gap: Spacing.md }}>
          {exercises.map((pe, i) => {
            const e = exerciseById(pe.exerciseId);
            if (!e) return null;
            return (
              <FadeIn key={pe.exerciseId} delay={Math.min(i, 8) * 30}>
                <Card>
                  <Row>
                    <Pressable onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: e.id } })} accessibilityLabel={`How to do ${e.name}`}>
                      <ExerciseThumb muscle={e.muscle} id={e.id} size={64} />
                    </Pressable>
                    <View style={{ flex: 1 }}>
                      <Txt variant="label" numberOfLines={2}>{`${i + 1}. ${e.name}`}</Txt>
                      <Txt variant="caption" color="secondary" numberOfLines={1}>{e.targets.join(', ')}</Txt>
                    </View>
                    <View style={{ gap: 6 }}>
                      <Pressable hitSlop={6} onPress={() => move(i, -1)} accessibilityLabel="Move up">
                        <Ionicons name="chevron-up" size={18} color={i === 0 ? p.border : p.textSecondary} />
                      </Pressable>
                      <Pressable hitSlop={6} onPress={() => move(i, 1)} accessibilityLabel="Move down">
                        <Ionicons name="chevron-down" size={18} color={i === exercises.length - 1 ? p.border : p.textSecondary} />
                      </Pressable>
                    </View>
                    <Pressable
                      hitSlop={6}
                      onPress={() => {
                        tap();
                        setExercises((l) => l.filter((_, j) => j !== i));
                      }}
                      accessibilityLabel={`Remove ${e.name}`}>
                      <Ionicons name="trash-outline" size={18} color={p.danger} />
                    </Pressable>
                  </Row>
                  <Row style={{ justifyContent: 'space-around', marginTop: Spacing.md }}>
                    <Labeled label="Sets">
                      <Stepper compact value={pe.sets} min={1} max={10} onChange={(v) => setExercises((l) => l.map((x, j) => (j === i ? { ...x, sets: v } : x)))} />
                    </Labeled>
                    <Labeled label={e.muscle === 'Cardio' || e.id === 'plank' ? 'Secs' : 'Reps'}>
                      <Stepper compact value={pe.reps} min={1} max={300} onChange={(v) => setExercises((l) => l.map((x, j) => (j === i ? { ...x, reps: v } : x)))} />
                    </Labeled>
                  </Row>
                </Card>
              </FadeIn>
            );
          })}
        </View>
      )}

      {isNew ? (
        <>
          <Button title="Save routine" icon="bookmark" disabled={exercises.length === 0} onPress={save} style={{ marginTop: Spacing.xxl }} />
          <Button title="Keep picking" variant="ghost" onPress={() => router.back()} style={{ marginTop: Spacing.sm }} />
        </>
      ) : (
        <>
          <Button
            title={inProgress ? 'Carry on workout' : 'Start workout'}
            icon="play"
            disabled={exercises.length === 0}
            onPress={() => router.push({ pathname: '/workout/[day]', params: { day: `r:${id}` } })}
            style={{ marginTop: Spacing.xxl }}
          />
          {confirmDelete ? (
            <Card style={{ marginTop: Spacing.md, gap: Spacing.sm }}>
              <Txt variant="label">Delete this routine? Your past workouts stay in your history.</Txt>
              <Row>
                <Button title="Keep it" variant="outline" size="md" onPress={() => setConfirmDelete(false)} style={{ flex: 1 }} />
                <Button
                  title="Delete"
                  variant="danger"
                  size="md"
                  style={{ flex: 1 }}
                  onPress={() => {
                    update((s) => ({
                      ...s,
                      routines: s.routines.filter((r) => r.id !== id),
                      activeSession: s.activeSession?.key === `r:${id}` ? null : s.activeSession,
                    }));
                    router.back();
                  }}
                />
              </Row>
            </Card>
          ) : (
            <Button title="Delete routine" variant="ghost" onPress={() => setConfirmDelete(true)} style={{ marginTop: Spacing.sm }} />
          )}
        </>
      )}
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
