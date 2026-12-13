import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ExerciseThumb } from '@/components/exercise-thumb';
import { hasVideo } from '@/components/exercise-video';
import { MuscleGrid } from '@/components/muscle-grid';
import {
  Card,
  EmptyState,
  FadeIn,
  Field,
  Row,
  Screen,
  ScreenHeader,
  SectionTitle,
  Segmented,
  Txt,
  tap,
} from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { EXERCISES, exerciseById, LIBRARY, MUSCLE_GROUPS, type Difficulty } from '@/data/exercises';
import { PROGRAMS, TEMPLATE_WORKOUTS, goalLabel } from '@/data/programs';
import { usePalette } from '@/hooks/use-palette';
import { DAY_NAMES } from '@/lib/dates';
import { routineMinutes, useRoutineDraft } from '@/lib/routines';
import { useStore } from '@/store/store';
import type { DayPlan } from '@/store/types';

type Tab = 'all' | 'yours' | 'programs' | 'exercises';

const planMinutes = (plan: DayPlan) =>
  plan.exercises.reduce((s, e) => s + (exerciseById(e.exerciseId)?.minutes ?? 5) * (e.sets / 3), 0);

export default function WorkoutsScreen() {
  const params = useLocalSearchParams<{ tab?: Tab }>();
  const [tab, setTab] = useState<Tab>(params.tab ?? 'all');
  useEffect(() => {
    if (params.tab) setTab(params.tab);
  }, [params.tab]);
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const draft = useRoutineDraft();
  const footer =
    tab === 'all' && !query.trim() && picked.length ? <PlanBar muscles={picked} /> : draft.ids.length ? <DraftBar count={draft.ids.length} /> : null;

  return (
    <Screen tabs footer={footer}>
      <ScreenHeader title="Workouts" />
      <Field icon="search" placeholder="Search for exercises" value={query} onChangeText={setQuery} style={{ marginBottom: Spacing.lg }} returnKeyType="search" />
      {query.trim() ? (
        <SearchResults query={query.trim().toLowerCase()} />
      ) : (
        <>
          <Segmented
            value={tab}
            onChange={setTab}
            options={[
              { value: 'all', label: 'Build' },
              { value: 'yours', label: 'Yours' },
              { value: 'programs', label: 'Programs' },
              { value: 'exercises', label: 'Exercises' },
            ]}
          />
          <FadeIn key={tab}>
            {tab === 'all' && <MuscleTab picked={picked} onToggle={(k) => setPicked((x) => (x.includes(k) ? x.filter((y) => y !== k) : [...x, k]))} />}
            {tab === 'yours' && <YoursTab onSeeAll={() => setTab('all')} onBrowse={() => setTab('exercises')} />}
            {tab === 'programs' && <ProgramsTab />}
            {tab === 'exercises' && <ExercisesTab />}
          </FadeIn>
        </>
      )}
    </Screen>
  );
}

function YoursTab({ onSeeAll, onBrowse }: { onSeeAll: () => void; onBrowse: () => void }) {
  const { state } = useStore();
  const p = usePalette();
  const days = Object.keys(state.plans).map(Number).sort((a, b) => a - b);

  return (
    <View>
      <SectionTitle title="Your Week" action="New week" onAction={onSeeAll} />
      {days.length === 0 ? (
        <Card>
          <EmptyState icon="calendar-outline" title="No training days yet" body="Pick the days you want to train and we'll set up your week." action="Choose days" onAction={() => router.push('/goals')} />
        </Card>
      ) : (
        <View style={{ gap: Spacing.md }}>
          {days.map((d) => {
            const plan = state.plans[d];
            return (
              <Card key={d} onPress={() => router.push({ pathname: '/workout-detail/[key]', params: { key: String(d) } })} style={styles.planRow}>
                <View style={[styles.planIcon, { backgroundColor: p.accentDim }]}>
                  <Ionicons name="barbell" size={22} color={p.accent} />
                </View>
                <View style={{ flex: 1 }}>
                  <Txt variant="heading">{DAY_NAMES[d]}</Txt>
                  <Txt variant="label" color="secondary">{plan.name}</Txt>
                  <Txt variant="caption" color="muted">
                    {plan.exercises.length} exercises · {Math.round(planMinutes(plan))} min
                  </Txt>
                </View>
                <Pressable
                  accessibilityLabel={`Start ${DAY_NAMES[d]} workout`}
                  hitSlop={8}
                  disabled={plan.exercises.length === 0}
                  onPress={() => {
                    tap();
                    router.push({ pathname: '/workout/[day]', params: { day: String(d) } });
                  }}
                  style={[styles.play, { backgroundColor: p.accent, opacity: plan.exercises.length ? 1 : 0.4 }]}>
                  <Ionicons name="play" size={16} color={p.onAccent} />
                </Pressable>
              </Card>
            );
          })}
        </View>
      )}

      <SectionTitle title="My Routines" />
      {state.routines.length === 0 ? (
        <Card>
          <EmptyState icon="construct-outline" title="No routines yet" body="Open any exercise and tap Add to routine to make your own list." action="Browse exercises" onAction={onBrowse} />
        </Card>
      ) : (
        <View style={{ gap: Spacing.md }}>
          {state.routines.map((r) => {
            const inProgress = state.activeSession?.key === `r:${r.id}`;
            return (
              <Card key={r.id} onPress={() => router.push({ pathname: '/workout-detail/[key]', params: { key: `r:${r.id}` } })} style={styles.planRow}>
                <ExerciseThumb muscle={exerciseById(r.exercises[0]?.exerciseId ?? '')?.muscle ?? 'Core'} id={r.exercises[0]?.exerciseId} size={46} rounded={23} />
                <View style={{ flex: 1 }}>
                  <Txt variant="heading">{r.name}</Txt>
                  <Txt variant="caption" color={inProgress ? 'accent' : 'muted'}>
                    {inProgress ? 'In progress · tap to carry on' : `${r.exercises.length} exercises · ${routineMinutes(r)} min`}
                  </Txt>
                </View>
                <Pressable
                  accessibilityLabel={`Start ${r.name}`}
                  hitSlop={8}
                  onPress={() => {
                    tap();
                    router.push({ pathname: '/workout/[day]', params: { day: `r:${r.id}` } });
                  }}
                  style={[styles.play, { backgroundColor: p.accent }]}>
                  <Ionicons name="play" size={16} color={p.onAccent} />
                </Pressable>
              </Card>
            );
          })}
        </View>
      )}

      <SectionTitle title="Explore Workouts" action="See all" onAction={onSeeAll} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.md }}>
        {TEMPLATE_WORKOUTS.map((w) => {
          const first = exerciseById(w.exerciseIds[0])!;
          const mins = w.exerciseIds.reduce((s, id) => s + (exerciseById(id)?.minutes ?? 5), 0);
          return (
            <Pressable key={w.id} onPress={() => router.push({ pathname: '/workout-detail/[key]', params: { key: `w:${w.id}` } })} style={styles.exploreCard}>
              <ExerciseThumb muscle={first.muscle} id={first.id} size="100%" rounded={Radius.lg} />
              <View style={styles.exploreLabel}>
                <Txt variant="label">{w.name}</Txt>
                <Txt variant="caption" color="secondary">{mins - 5}–{mins + 5} min</Txt>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

function ExerciseRow({ id }: { id: string }) {
  const e = exerciseById(id)!;
  const palette = usePalette();
  const draft = useRoutineDraft();
  const picked = draft.has(id);
  return (
    <Card onPress={() => router.push({ pathname: '/exercise/[id]', params: { id } })} style={[styles.exRow, picked && { borderColor: palette.accent }]}>
      <ExerciseThumb muscle={e.muscle} id={e.id} size={64} />
      <View style={{ flex: 1 }}>
        <Txt variant="label" numberOfLines={2}>{e.name}</Txt>
        <Txt variant="caption" color="secondary" numberOfLines={1}>
          {e.difficulty} · {e.equipment}
        </Txt>
        <Row gap={6} style={{ marginTop: 4 }}>
          <DifficultyDots level={e.difficulty} />
          {hasVideo(e.id) || e.dbId ? <Txt variant="caption" color="muted">See how</Txt> : null}
        </Row>
      </View>
      <Pressable
        accessibilityLabel={picked ? `Remove ${e.name} from routine` : `Add ${e.name} to routine`}
        hitSlop={10}
        onPress={() => {
          tap();
          draft.toggle(id);
        }}
        style={[styles.add, { borderColor: palette.accent, backgroundColor: picked ? palette.accent : 'transparent' }]}>
        <Ionicons name={picked ? 'checkmark' : 'add'} size={20} color={picked ? palette.onAccent : palette.accent} />
      </Pressable>
    </Card>
  );
}

/** Long lists render 25 at a time. */
function PagedList({ ids }: { ids: string[] }) {
  const [n, setN] = useState(25);
  return (
    <View style={{ gap: Spacing.sm }}>
      {ids.slice(0, n).map((id) => (
        <ExerciseRow key={id} id={id} />
      ))}
      {ids.length > n && (
        <Pressable onPress={() => setN((x) => x + 25)} style={{ alignSelf: 'center', padding: Spacing.md }} hitSlop={8}>
          <Txt variant="label" color="accent">{`Show more (${ids.length - n} left)`}</Txt>
        </Pressable>
      )}
    </View>
  );
}

function DraftBar({ count }: { count: number }) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        tap();
        router.push({ pathname: '/routine/[id]', params: { id: 'new' } });
      }}
      style={({ pressed }) => [styles.draftBar, { backgroundColor: p.accent, shadowColor: p.accent }, pressed && { opacity: 0.85 }]}>
      <View style={[styles.draftCount, { backgroundColor: p.onAccent }]}>
        <Txt variant="label" style={{ color: p.accent, fontWeight: '800' }}>{count}</Txt>
      </View>
      <Txt variant="label" style={{ color: p.onAccent, flex: 1, fontWeight: '700' }}>
        {count === 1 ? 'exercise picked' : 'exercises picked'}
      </Txt>
      <Txt variant="label" style={{ color: p.onAccent, fontWeight: '700' }}>Review routine</Txt>
      <Ionicons name="chevron-forward" size={18} color={p.onAccent} />
    </Pressable>
  );
}

function DifficultyDots({ level }: { level: Difficulty }) {
  const p = usePalette();
  const n = level === 'Beginner' ? 1 : level === 'Intermediate' ? 2 : 3;
  return (
    <Row gap={3}>
      {[0, 1, 2].map((i) => (
        <View key={i} style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: i < n ? p.accent : p.border }} />
      ))}
    </Row>
  );
}

function LibraryByMuscle() {
  return (
    <View>
      {MUSCLE_GROUPS.map((m) => {
        const list = EXERCISES.filter((e) => e.muscle === m);
        if (!list.length) return null;
        return (
          <View key={m}>
            <SectionTitle title={m} />
            <View style={{ gap: Spacing.sm }}>
              {list.map((e) => (
                <ExerciseRow key={e.id} id={e.id} />
              ))}
            </View>
          </View>
        );
      })}
    </View>
  );
}

function ProgramsTab() {
  const [level, setLevel] = useState<Difficulty | 'all'>('all');
  const list = PROGRAMS.filter((x) => level === 'all' || x.level === level);
  return (
    <View>
      <Chips
        value={level}
        onChange={setLevel}
        options={['all', 'Beginner', 'Intermediate', 'Advanced'] as const}
        label={(v) => (v === 'all' ? 'All levels' : v)}
      />
      <View style={{ gap: Spacing.md }}>
        {list.map((prog) => (
          <Card key={prog.id} onPress={() => router.push({ pathname: '/program/[id]', params: { id: prog.id } })}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Txt variant="heading">{prog.name}</Txt>
              <Txt variant="caption" color="accent">{prog.level}</Txt>
            </Row>
            <Txt variant="label" color="secondary" style={{ marginTop: 4 }}>{prog.description}</Txt>
            <Txt variant="caption" color="muted" style={{ marginTop: Spacing.sm }}>
              {goalLabel(prog.goal)} · {prog.weeks} weeks · {prog.perWeek}x per week
            </Txt>
          </Card>
        ))}
      </View>
    </View>
  );
}

function MuscleTab({ picked, onToggle }: { picked: string[]; onToggle: (key: string) => void }) {
  return (
    <View>
      <SectionTitle title="Pick the muscles you want to train" />
      <Txt variant="label" color="secondary" style={{ marginTop: -Spacing.sm, marginBottom: Spacing.lg }}>
        Tap as many as you like. We'll build a weekly routine for your training days to get you to your dream body.
      </Txt>
      <MuscleGrid onSelect={(t) => onToggle(t.key)} selected={picked} />
    </View>
  );
}

function PlanBar({ muscles }: { muscles: string[] }) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        tap();
        router.push({ pathname: '/plan-week', params: { muscles: muscles.join(',') } });
      }}
      style={({ pressed }) => [styles.draftBar, { backgroundColor: p.accent, shadowColor: p.accent }, pressed && { opacity: 0.85 }]}>
      <View style={[styles.draftCount, { backgroundColor: p.onAccent }]}>
        <Txt variant="label" style={{ color: p.accent, fontWeight: '800' }}>{muscles.length}</Txt>
      </View>
      <Txt variant="label" style={{ color: p.onAccent, flex: 1, fontWeight: '700' }}>
        {muscles.length === 1 ? 'muscle picked' : 'muscles picked'}
      </Txt>
      <Txt variant="label" style={{ color: p.onAccent, fontWeight: '700' }}>Build my week</Txt>
      <Ionicons name="sparkles" size={16} color={p.onAccent} />
    </Pressable>
  );
}

function ExercisesTab() {
  const [muscle, setMuscle] = useState<(typeof MUSCLE_GROUPS)[number] | 'all'>('all');
  const list = useMemo(() => LIBRARY.filter((e) => muscle === 'all' || e.muscle === muscle).map((e) => e.id), [muscle]);
  return (
    <View>
      <Chips value={muscle} onChange={setMuscle} options={['all', ...MUSCLE_GROUPS] as const} label={(v) => (v === 'all' ? 'All' : v)} />
      <PagedList key={muscle} ids={list} />
    </View>
  );
}

function SearchResults({ query }: { query: string }) {
  const ids = useMemo(
    () => LIBRARY.filter((e) => `${e.name} ${e.muscle} ${e.targets.join(' ')} ${e.equipment}`.toLowerCase().includes(query)).map((e) => e.id),
    [query],
  );
  if (!ids.length) return <EmptyState icon="search" title="No matches" body={`Nothing found for "${query}".`} />;
  return <PagedList key={query} ids={ids} />;
}

function Chips<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: readonly T[];
  label: (v: T) => string;
}) {
  const p = usePalette();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.sm, paddingVertical: Spacing.lg }}>
      {options.map((o) => {
        const active = o === value;
        return (
          <Pressable
            key={o}
            onPress={() => {
              tap();
              onChange(o);
            }}
            style={[styles.chip, { borderColor: active ? p.accent : p.border, backgroundColor: active ? p.accentDim : 'transparent' }]}>
            <Txt variant="label" color={active ? 'accent' : 'secondary'}>{label(o)}</Txt>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  planRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingVertical: Spacing.md },
  planIcon: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  play: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  exploreCard: { width: 150, height: 170, borderRadius: Radius.lg, overflow: 'hidden' },
  exploreLabel: { position: 'absolute', left: 10, bottom: 10, right: 10 },
  exRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.md },
  add: { width: 38, height: 38, borderRadius: 19, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  draftBar: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, borderRadius: Radius.pill, paddingVertical: 12, paddingHorizontal: 14, shadowOpacity: 0.6, shadowRadius: 16, shadowOffset: { width: 0, height: 4 }, elevation: 8 },
  draftCount: { minWidth: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  chip: { borderWidth: 1, borderRadius: Radius.pill, paddingHorizontal: 14, paddingVertical: 7 },
});
