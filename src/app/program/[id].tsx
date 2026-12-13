import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ExerciseThumb } from '@/components/exercise-thumb';
import { Button, Card, EmptyState, FadeIn, Row, Screen, ScreenHeader, SectionTitle, Txt, tap } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { exerciseById } from '@/data/exercises';
import { goalLabel, programById, templateById } from '@/data/programs';
import { usePalette } from '@/hooks/use-palette';
import { DAY_NAMES, DAY_SHORT } from '@/lib/dates';
import { planFromTemplate } from '@/store/defaults';
import { useStore } from '@/store/store';

export default function ProgramDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, update } = useStore();
  const p = usePalette();
  const [applied, setApplied] = useState<string | null>(null);
  const days = [...state.profile.trainingDays].sort((a, b) => a - b);

  // Single workout template (from "Explore workouts")
  if (id?.startsWith('w:')) {
    const w = templateById(id.slice(2));
    if (!w) return <NotFound />;
    const setDay = (d: number) => {
      update((s) => ({ ...s, plans: { ...s.plans, [d]: planFromTemplate(w.id) } }));
      setApplied(`${w.name} set for ${DAY_NAMES[d]}.`);
    };
    return (
      <Screen>
        <ScreenHeader title={w.name} subtitle={w.focus} back />
        <FadeIn>
          <View style={{ gap: Spacing.sm }}>
            {w.exerciseIds.map((eid) => {
              const e = exerciseById(eid)!;
              return (
                <Card key={eid} onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: eid } })} style={styles.row}>
                  <ExerciseThumb muscle={e.muscle} id={e.id} size={46} />
                  <View style={{ flex: 1 }}>
                    <Txt variant="label">{e.name}</Txt>
                    <Txt variant="caption" color="secondary">{`${e.defaultSets} × ${e.defaultReps} · ${e.difficulty}`}</Txt>
                  </View>
                </Card>
              );
            })}
          </View>
          <SectionTitle title="Use on a training day" />
          {days.length === 0 ? (
            <Txt variant="label" color="secondary">Choose your training days first in Profile &gt; Your Goals.</Txt>
          ) : (
            <Row gap={Spacing.sm} style={{ flexWrap: 'wrap' }}>
              {days.map((d) => (
                <Pressable
                  key={d}
                  onPress={() => {
                    tap();
                    setDay(d);
                  }}
                  style={[styles.chip, { borderColor: p.border, backgroundColor: p.card }]}>
                  <Txt variant="label">{DAY_SHORT[d]}</Txt>
                </Pressable>
              ))}
            </Row>
          )}
          {applied ? <Txt variant="label" color="accent" style={{ marginTop: Spacing.md }}>{applied}</Txt> : null}
        </FadeIn>
      </Screen>
    );
  }

  const prog = programById(id ?? '');
  if (!prog) return <NotFound />;

  const apply = () => {
    update((s) => {
      const td = [...s.profile.trainingDays].sort((a, b) => a - b);
      const plans: typeof s.plans = {};
      td.forEach((d, i) => {
        plans[d] = planFromTemplate(prog.rotation[i % prog.rotation.length]);
      });
      return { ...s, plans, profile: { ...s.profile, level: prog.level } };
    });
    setApplied(`${prog.name} is now your weekly plan.`);
  };

  return (
    <Screen>
      <ScreenHeader title={prog.name} subtitle={`${prog.level} · ${goalLabel(prog.goal)}`} back />
      <FadeIn>
        <Card>
          <Txt variant="label" color="secondary">{prog.description}</Txt>
          <Row gap={Spacing.xl} style={{ marginTop: Spacing.lg }}>
            <Fact value={`${prog.weeks}`} label="Weeks" />
            <Fact value={`${prog.perWeek}x`} label="Per week" />
            <Fact value={prog.level} label="Level" />
          </Row>
        </Card>
        <SectionTitle title="Weekly rotation" />
        <View style={{ gap: Spacing.sm }}>
          {prog.rotation.map((wid, i) => {
            const w = templateById(wid)!;
            return (
              <Card key={`${wid}-${i}`} onPress={() => router.push({ pathname: '/workout-detail/[key]', params: { key: `w:${wid}` } })} style={styles.row}>
                <View style={[styles.idx, { backgroundColor: p.accentDim }]}>
                  <Txt variant="label" color="accent">{i + 1}</Txt>
                </View>
                <View style={{ flex: 1 }}>
                  <Txt variant="label">{w.name}</Txt>
                  <Txt variant="caption" color="secondary">{`${w.exerciseIds.length} exercises · ${w.focus}`}</Txt>
                </View>
              </Card>
            );
          })}
        </View>
        {days.length < prog.perWeek && (
          <Txt variant="caption" color="muted" style={{ marginTop: Spacing.md }}>
            {`This program is built for ${prog.perWeek} days a week. You train ${days.length}, so we'll use the first ${days.length} sessions.`}
          </Txt>
        )}
        <Button title="Start this program" onPress={apply} style={{ marginTop: Spacing.xl }} disabled={days.length === 0} />
        <Txt variant="caption" color="muted" align="center" style={{ marginTop: Spacing.sm }}>
          This replaces the workouts on your training days.
        </Txt>
        {applied ? (
          <Txt variant="label" color="accent" align="center" style={{ marginTop: Spacing.md }}>
            {applied}
          </Txt>
        ) : null}
      </FadeIn>
    </Screen>
  );
}

function NotFound() {
  return (
    <Screen>
      <ScreenHeader title="Program" back />
      <EmptyState icon="alert-circle" title="Not found" body="This program is no longer available." />
    </Screen>
  );
}

function Fact({ value, label }: { value: string; label: string }) {
  return (
    <View>
      <Txt variant="heading">{value}</Txt>
      <Txt variant="caption" color="secondary">{label}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.md },
  chip: { borderWidth: 1, borderRadius: Radius.pill, paddingHorizontal: 18, paddingVertical: 9 },
  idx: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
