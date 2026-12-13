import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ExerciseThumb } from '@/components/exercise-thumb';
import { MuscleArt, type MuscleTile } from '@/components/muscle-grid';
import { EmptyState, FadeIn, IconButton, Row, Screen, ScreenHeader, Txt, tap } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { exerciseById, type Exercise } from '@/data/exercises';
import { goalLabel } from '@/data/programs';
import { usePalette } from '@/hooks/use-palette';
import { DAY_NAMES, DAY_SHORT } from '@/lib/dates';
import { newRoutineId } from '@/lib/routines';
import { blocks, doseLabel, refreshExercises, resolveWorkout, targetSlugs, targetTiles, warmupFor, workoutFacts } from '@/lib/workout-detail';
import { useStore } from '@/store/store';
import type { PlanExercise } from '@/store/types';

/**
 * What you see when you tap a workout: the title and facts, the muscles it trains,
 * the warm-up and blocks of exercises, and a floating Start Workout button.
 */
export default function WorkoutDetail() {
  const { key, ids } = useLocalSearchParams<{ key: string; ids?: string }>();
  const { state, update } = useStore();
  const p = usePalette();
  const w = useMemo(() => resolveWorkout(key, state, ids), [key, state, ids]);
  // Explore workouts are not stored, so a refresh of one lives here until it is saved.
  const [templateList, setTemplateList] = useState<PlanExercise[] | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [open, setOpen] = useState<Record<string, boolean>>({});

  const exercises = useMemo(() => (w?.kind === 'template' && templateList) || w?.exercises || [], [w, templateList]);
  const warmup = useMemo(() => warmupFor(exercises), [exercises]);
  const facts = useMemo(() => workoutFacts(exercises), [exercises]);
  const tiles = useMemo(() => targetTiles(exercises), [exercises]);
  const slugs = useMemo(() => targetSlugs(exercises), [exercises]);

  if (!w) {
    return (
      <Screen>
        <ScreenHeader title="Workout" back />
        <EmptyState icon="barbell-outline" title="Workout not found" body="It may have been changed or deleted." action="Back to Workouts" onAction={() => router.replace('/workouts')} />
      </Screen>
    );
  }

  const flash = (t: string) => {
    setNote(t);
    setTimeout(() => setNote((n) => (n === t ? null : n)), 2200);
  };

  const setList = (next: PlanExercise[]) => {
    if (w.kind === 'template') setTemplateList(next);
    else if (w.kind === 'routine') update((s) => ({ ...s, routines: s.routines.map((r) => (r.id === w.id ? { ...r, exercises: next } : r)) }));
    else update((s) => ({ ...s, plans: { ...s.plans, [Number(w.id)]: { ...s.plans[Number(w.id)], exercises: next } } }));
  };

  /** Keep a copy in My Routines and return its id. */
  const saveCopy = () => {
    if (w.kind === 'routine') return w.id;
    if (savedId) return savedId;
    const rid = newRoutineId();
    update((s) => ({ ...s, routines: [{ id: rid, name: w.name, createdAt: new Date().toISOString(), exercises }, ...s.routines] }));
    setSavedId(rid);
    return rid;
  };

  const customize = () => {
    tap();
    if (w.kind === 'day') router.push({ pathname: '/plan/[day]', params: { day: w.id } });
    else router.push({ pathname: '/routine/[id]', params: { id: saveCopy() } });
  };

  const start = () => {
    tap();
    if (w.kind === 'template') {
      router.push({ pathname: '/workout/[day]', params: { day: `w:${w.id}`, ...(templateList ? { ids: templateList.map((x) => x.exerciseId).join(',') } : {}) } });
    } else {
      router.push({ pathname: '/workout/[day]', params: { day: key } });
    }
  };

  const inProgress = state.activeSession?.key === key;
  const isSaved = w.kind === 'routine' || !!savedId;
  const goal = state.profile.goal ? goalLabel(state.profile.goal) : null;
  const meta = [`${facts.minutes} min`, facts.focus, goal, facts.level, facts.equipment, 'With warm-up'].filter(Boolean) as string[];
  const trainingDays = [...state.profile.trainingDays].sort((a, b) => a - b);

  const half = (view: 'front' | 'back'): MuscleTile => ({ key: view, label: view, view, crop: { top: 0.03, bottom: 0.97 }, slugs, muscles: [] });

  return (
    <Screen
      footer={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={inProgress ? 'Carry on workout' : 'Start workout'}
          disabled={exercises.length === 0}
          onPress={start}
          style={({ pressed }) => [styles.start, { backgroundColor: p.accent, shadowColor: p.accent, opacity: exercises.length ? 1 : 0.45 }, pressed && { transform: [{ scale: 0.98 }] }]}>
          <View style={[styles.startIcon, { backgroundColor: p.onAccent }]}>
            <Ionicons name="play" size={16} color={p.accent} style={{ marginLeft: 2 }} />
          </View>
          <Txt variant="heading" style={{ color: p.onAccent, fontSize: 18 }}>{inProgress ? 'Carry On' : 'Start Workout'}</Txt>
        </Pressable>
      }>
      <LinearGradient pointerEvents="none" colors={[p.accentGlow, 'transparent']} style={styles.glow} />

      <IconButton name="arrow-back" plain label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/workouts'))} />

      <FadeIn>
        <Row style={{ alignItems: 'flex-start', marginTop: Spacing.sm }}>
          <Txt variant="display" style={{ flex: 1, fontSize: 32, lineHeight: 38 }}>{w.name}</Txt>
          <Pressable accessibilityRole="button" accessibilityLabel="Customize workout" onPress={customize} style={[styles.tune, { backgroundColor: p.text }]}>
            <Ionicons name="options-outline" size={24} color="#000" />
          </Pressable>
        </Row>
        <Txt variant="body" color="secondary" style={{ marginTop: Spacing.md, lineHeight: 22 }}>
          {meta.join('  ·  ')}
        </Txt>
        {w.kind === 'day' && (
          <Txt variant="label" color="accent" style={{ marginTop: 4 }}>{`Your ${DAY_NAMES[Number(w.id)]} workout`}</Txt>
        )}

        {/* Muscles this workout trains */}
        <View style={[styles.muscleCard, { backgroundColor: p.card, borderColor: p.border }]}>
          <View style={{ flex: 1, gap: Spacing.md, paddingVertical: Spacing.lg }}>
            <View style={[styles.badge, { backgroundColor: p.accent }]}>
              <Txt variant="caption" style={{ color: p.onAccent, fontWeight: '700' }}>Target muscles</Txt>
            </View>
            <Txt variant="body" style={{ lineHeight: 21 }}>
              {tiles.length ? `${listWords(tiles.slice(0, 3).map((t) => t.label))} do most of the work today.` : 'Add exercises to see the muscles you will train.'}
            </Txt>
            <Pressable accessibilityRole="button" onPress={customize} style={[styles.outlinePill, { borderColor: p.text }]}>
              <Txt variant="label">Customize workout</Txt>
            </Pressable>
          </View>
          <View style={styles.figures} pointerEvents="none">
            <MuscleArt tile={half('front')} width={58} height={150} />
            <MuscleArt tile={half('back')} width={58} height={150} />
          </View>
        </View>
      </FadeIn>

      {/* Exercises sheet */}
      <View style={[styles.sheet, { backgroundColor: p.card }]}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Refresh exercises"
            onPress={() => {
              tap();
              setList(refreshExercises(exercises));
              flash('New exercises for the same muscles');
            }}
            style={[styles.pill, { backgroundColor: p.cardRaised }]}>
            <Ionicons name="refresh" size={20} color={p.text} />
            <Txt variant="body">Refresh</Txt>
          </Pressable>
          <Row gap={Spacing.sm}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isSaved ? 'Saved to your routines' : 'Save to your routines'}
              onPress={() => {
                tap();
                if (isSaved) flash('Already in My Routines');
                else {
                  saveCopy();
                  flash('Saved to My Routines');
                }
              }}
              style={[styles.round, { backgroundColor: p.cardRaised }]}>
              <Ionicons name={isSaved ? 'bookmark' : 'bookmark-outline'} size={20} color={isSaved ? p.accent : p.text} />
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="More options" onPress={() => { tap(); setMenu((m) => !m); }} style={[styles.round, { backgroundColor: menu ? p.accentDim : p.cardRaised }]}>
              <Ionicons name="ellipsis-horizontal" size={20} color={menu ? p.accent : p.text} />
            </Pressable>
          </Row>
        </Row>

        {note && (
          <Txt variant="label" color="accent" style={{ marginTop: Spacing.md }}>{note}</Txt>
        )}

        {menu && (
          <View style={[styles.menu, { backgroundColor: p.cardRaised, borderColor: p.border }]}>
            <MenuRow icon="create-outline" text={w.kind === 'day' ? 'Edit exercises, sets and reps' : 'Edit as my routine'} onPress={customize} />
            {w.kind === 'template' && (
              <>
                <Txt variant="caption" color="secondary" style={{ marginTop: Spacing.sm }}>Use on a training day</Txt>
                {trainingDays.length === 0 ? (
                  <Txt variant="label" color="secondary">Choose your training days first in Profile &gt; Your Goals.</Txt>
                ) : (
                  <Row gap={Spacing.sm} style={{ flexWrap: 'wrap' }}>
                    {trainingDays.map((d) => (
                      <Pressable
                        key={d}
                        onPress={() => {
                          tap();
                          update((s) => ({ ...s, plans: { ...s.plans, [d]: { name: w.name, exercises } } }));
                          flash(`${w.name} set for ${DAY_NAMES[d]}`);
                        }}
                        style={[styles.chip, { borderColor: p.border, backgroundColor: p.card }]}>
                        <Txt variant="label">{`+ ${DAY_SHORT[d]}`}</Txt>
                      </Pressable>
                    ))}
                  </Row>
                )}
              </>
            )}
          </View>
        )}

        {exercises.length === 0 ? (
          <EmptyState icon="barbell-outline" title="No exercises yet" body="Tap Customize workout to add some." />
        ) : (
          <>
            <Section
              title="Warm Up"
              items={warmup.map((e) => ({ e, dose: `${e.defaultReps}s each side` }))}
              show={1}
              open={!!open.warm}
              onToggle={() => setOpen((o) => ({ ...o, warm: !o.warm }))}
            />
            {blocks(exercises).map((b, bi) => (
              <Section
                key={bi}
                title={`Block ${bi + 1}`}
                items={b.map((pe) => ({ e: exerciseById(pe.exerciseId), dose: '', pe })).filter((x): x is { e: Exercise; dose: string; pe: PlanExercise } => !!x.e).map((x) => ({ e: x.e, dose: doseLabel(x.e, x.pe) }))}
                show={3}
                open={!!open[bi]}
                onToggle={() => setOpen((o) => ({ ...o, [bi]: !o[bi] }))}
              />
            ))}
          </>
        )}
      </View>
    </Screen>
  );
}

function listWords(xs: string[]) {
  if (xs.length <= 1) return xs.join('');
  return `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`;
}

function MenuRow({ icon, text, onPress }: { icon: React.ComponentProps<typeof Ionicons>['name']; text: string; onPress: () => void }) {
  const p = usePalette();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.menuRow}>
      <Ionicons name={icon} size={18} color={p.text} />
      <Txt variant="body" style={{ flex: 1 }}>{text}</Txt>
      <Ionicons name="chevron-forward" size={16} color={p.textMuted} />
    </Pressable>
  );
}

function Section({ title, items, show, open, onToggle }: { title: string; items: { e: Exercise; dose: string }[]; show: number; open: boolean; onToggle: () => void }) {
  const p = usePalette();
  if (!items.length) return null;
  const visible = open ? items : items.slice(0, show);
  const hidden = items.length - visible.length;
  return (
    <View style={{ marginTop: Spacing.xxl }}>
      <Row style={{ justifyContent: 'space-between', paddingBottom: Spacing.md, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: p.border }}>
        <Txt variant="title" style={{ fontSize: 22 }}>{title}</Txt>
        <Txt variant="label" color="muted">{`${items.length} ${items.length === 1 ? 'exercise' : 'exercises'}`}</Txt>
      </Row>
      {visible.map(({ e, dose }, i) => (
        <Pressable
          key={`${e.id}-${i}`}
          accessibilityRole="button"
          accessibilityLabel={`How to do ${e.name}`}
          onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: e.id } })}
          style={({ pressed }) => [styles.exRow, pressed && { opacity: 0.7 }]}>
          <ExerciseThumb muscle={e.muscle} id={e.id} size={76} rounded={Radius.sm} />
          <View style={{ flex: 1, gap: 4 }}>
            <Txt variant="heading" numberOfLines={2} style={{ fontSize: 18 }}>{e.name}</Txt>
            <Txt variant="body" color="secondary">{dose}</Txt>
          </View>
          <Ionicons name="ellipsis-horizontal" size={20} color={p.textSecondary} />
        </Pressable>
      ))}
      {(hidden > 0 || (open && items.length > show)) && (
        <Pressable accessibilityRole="button" onPress={() => { tap(); onToggle(); }} style={[styles.pill, styles.more, { backgroundColor: p.cardRaised }]}>
          <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color={p.text} />
          <Txt variant="body">{open ? 'Show less' : `${hidden} more`}</Txt>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  glow: { position: 'absolute', top: -200, left: -40, right: -40, height: 420, opacity: 0.55 },
  tune: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  muscleCard: { flexDirection: 'row', marginTop: Spacing.xxl, borderRadius: Radius.xl, borderWidth: 1, paddingLeft: Spacing.lg, overflow: 'hidden' },
  badge: { alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  outlinePill: { alignSelf: 'flex-start', borderWidth: 1.5, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 9 },
  figures: { flexDirection: 'row', alignItems: 'flex-end', alignSelf: 'flex-end', paddingRight: 8, paddingTop: 12 },
  sheet: { marginTop: Spacing.xxl, marginHorizontal: -Spacing.xl, paddingHorizontal: Spacing.xl, paddingTop: Spacing.xl, paddingBottom: Spacing.xxl, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 999, paddingHorizontal: 18, paddingVertical: 12, alignSelf: 'flex-start' },
  more: { marginTop: Spacing.sm, paddingVertical: 10 },
  round: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  menu: { marginTop: Spacing.md, borderRadius: Radius.lg, borderWidth: 1, padding: Spacing.md, gap: Spacing.sm },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingVertical: 6 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  exRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.lg, paddingVertical: Spacing.md },
  start: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.md, height: 60, borderRadius: 999, shadowOpacity: 0.5, shadowRadius: 18, shadowOffset: { width: 0, height: 0 } },
  startIcon: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
});
