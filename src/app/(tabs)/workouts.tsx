import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ExerciseThumb } from '@/components/exercise-thumb';
import { hasVideo } from '@/components/exercise-video';
import { MuscleGrid, tileMatches, type MuscleTile } from '@/components/muscle-grid';
import {
  Card,
  EmptyState,
  FadeIn,
  Field,
  IconButton,
  Row,
  Screen,
  ScreenHeader,
  SectionTitle,
  Segmented,
  Txt,
  tap,
} from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { EXERCISES, exerciseById, MUSCLE_GROUPS, type Difficulty } from '@/data/exercises';
import { PROGRAMS, TEMPLATE_WORKOUTS, goalLabel } from '@/data/programs';
import { usePalette } from '@/hooks/use-palette';
import { DAY_NAMES } from '@/lib/dates';
import { useStore } from '@/store/store';
import type { DayPlan } from '@/store/types';

type Tab = 'all' | 'yours' | 'programs' | 'exercises';

const planMinutes = (plan: DayPlan) =>
  plan.exercises.reduce((s, e) => s + (exerciseById(e.exerciseId)?.minutes ?? 5) * (e.sets / 3), 0);

export default function WorkoutsScreen() {
  const [tab, setTab] = useState<Tab>('yours');
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');

  return (
    <Screen tabs>
      <ScreenHeader
        title="Workouts"
        right={
          <IconButton
            name={searching ? 'close' : 'search'}
            plain
            label="Search"
            onPress={() => {
              setSearching((s) => !s);
              setQuery('');
            }}
          />
        }
      />
      {searching ? (
        <Field icon="search" placeholder="Search exercises and workouts" value={query} onChangeText={setQuery} autoFocus style={{ marginBottom: Spacing.lg }} />
      ) : null}
      {searching && query.trim() ? (
        <SearchResults query={query.trim().toLowerCase()} />
      ) : (
        <>
          <Segmented
            value={tab}
            onChange={setTab}
            options={[
              { value: 'all', label: 'All' },
              { value: 'yours', label: 'Yours' },
              { value: 'programs', label: 'Programs' },
              { value: 'exercises', label: 'Exercises' },
            ]}
          />
          <FadeIn key={tab}>
            {tab === 'all' && <AllTab />}
            {tab === 'yours' && <YoursTab onSeeAll={() => setTab('all')} />}
            {tab === 'programs' && <ProgramsTab />}
            {tab === 'exercises' && <ExercisesTab />}
          </FadeIn>
        </>
      )}
    </Screen>
  );
}

function YoursTab({ onSeeAll }: { onSeeAll: () => void }) {
  const { state } = useStore();
  const p = usePalette();
  const days = Object.keys(state.plans).map(Number).sort((a, b) => a - b);

  return (
    <View>
      <SectionTitle title="Your Plan" action="Edit days" onAction={() => router.push('/goals')} />
      {days.length === 0 ? (
        <Card>
          <EmptyState icon="calendar-outline" title="No training days yet" body="Pick the days you want to train and we'll set up your week." action="Choose days" onAction={() => router.push('/goals')} />
        </Card>
      ) : (
        <View style={{ gap: Spacing.md }}>
          {days.map((d) => {
            const plan = state.plans[d];
            return (
              <Card key={d} onPress={() => router.push({ pathname: '/plan/[day]', params: { day: String(d) } })} style={styles.planRow}>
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

      <SectionTitle title="Explore Workouts" action="See all" onAction={onSeeAll} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.md }}>
        {TEMPLATE_WORKOUTS.map((w) => {
          const first = exerciseById(w.exerciseIds[0])!;
          const mins = w.exerciseIds.reduce((s, id) => s + (exerciseById(id)?.minutes ?? 5), 0);
          return (
            <Pressable key={w.id} onPress={() => router.push({ pathname: '/program/[id]', params: { id: `w:${w.id}` } })} style={styles.exploreCard}>
              <ExerciseThumb muscle={first.muscle} size="100%" rounded={Radius.lg} />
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
  return (
    <Card onPress={() => router.push({ pathname: '/exercise/[id]', params: { id } })} style={styles.exRow}>
      <ExerciseThumb muscle={e.muscle} size={52} />
      <View style={{ flex: 1 }}>
        <Txt variant="label">{e.name}</Txt>
        <Txt variant="caption" color="secondary">
          {e.minutes} min · {e.difficulty}
        </Txt>
      </View>
      <DifficultyDots level={e.difficulty} />
      <Ionicons name="play-circle-outline" size={20} color={hasVideo(e.id) ? palette.accent : palette.textMuted} />
    </Card>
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

function AllTab() {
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

function ExercisesTab() {
  const [tile, setTile] = useState<MuscleTile | null>(null);
  const p = usePalette();
  if (!tile) {
    return (
      <View>
        <SectionTitle title="Muscle Groups" />
        <MuscleGrid onSelect={setTile} />
        <SectionTitle title="All Exercises" />
        <View style={{ gap: Spacing.sm }}>
          {EXERCISES.map((e) => (
            <ExerciseRow key={e.id} id={e.id} />
          ))}
        </View>
      </View>
    );
  }
  const list = EXERCISES.filter((e) => tileMatches(tile, e));
  const workoutsFor = TEMPLATE_WORKOUTS.filter((w) => w.exerciseIds.some((id) => list.some((e) => e.id === id)));
  return (
    <View>
      <Row style={{ marginTop: Spacing.xl, marginBottom: Spacing.md }}>
        <Pressable onPress={() => setTile(null)} hitSlop={8} accessibilityLabel="Back to muscle groups">
          <Ionicons name="arrow-back" size={20} color={p.text} />
        </Pressable>
        <Txt variant="heading">{tile.label}</Txt>
        <Txt variant="caption" color="secondary">{`${list.length} exercises`}</Txt>
      </Row>
      {workoutsFor.length > 0 && (
        <>
          <Txt variant="label" color="secondary" style={{ marginBottom: Spacing.sm }}>{`Workouts for ${tile.label.toLowerCase()}`}</Txt>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.sm, paddingBottom: Spacing.lg }}>
            {workoutsFor.map((w) => (
              <Card key={w.id} onPress={() => router.push({ pathname: '/program/[id]', params: { id: `w:${w.id}` } })} style={{ width: 150 }}>
                <Txt variant="label">{w.name}</Txt>
                <Txt variant="caption" color="secondary">{`${w.exerciseIds.length} exercises`}</Txt>
              </Card>
            ))}
          </ScrollView>
          <Txt variant="label" color="secondary" style={{ marginBottom: Spacing.sm }}>Exercises</Txt>
        </>
      )}
      {list.length === 0 ? (
        <EmptyState icon="barbell-outline" title="No exercises yet" body={`We're adding more ${tile.label.toLowerCase()} exercises soon.`} />
      ) : (
        <View style={{ gap: Spacing.sm }}>
          {list.map((e) => (
            <ExerciseRow key={e.id} id={e.id} />
          ))}
        </View>
      )}
    </View>
  );
}

function SearchResults({ query }: { query: string }) {
  const exercises = useMemo(
    () => EXERCISES.filter((e) => `${e.name} ${e.muscle} ${e.targets.join(' ')}`.toLowerCase().includes(query)),
    [query],
  );
  if (!exercises.length) return <EmptyState icon="search" title="No matches" body={`Nothing found for "${query}".`} />;
  return (
    <View style={{ gap: Spacing.sm }}>
      {exercises.map((e) => (
        <ExerciseRow key={e.id} id={e.id} />
      ))}
    </View>
  );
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
  chip: { borderWidth: 1, borderRadius: Radius.pill, paddingHorizontal: 14, paddingVertical: 7 },
});
