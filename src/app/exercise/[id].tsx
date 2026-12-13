import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { DottedPulse } from '@/components/dotted-pulse';
import { ExerciseVideo } from '@/components/exercise-video';
import { Button, Card, EmptyState, FadeIn, Row, Screen, ScreenHeader, SectionTitle, Txt, tap } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { exerciseById } from '@/data/exercises';
import { usePalette } from '@/hooks/use-palette';
import { DAY_SHORT } from '@/lib/dates';
import { useRoutineDraft } from '@/lib/routines';
import { useStore } from '@/store/store';

export default function ExerciseDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const ex = exerciseById(id);
  const { state, update } = useStore();
  const p = usePalette();
  const [added, setAdded] = useState<number | null>(null);
  const draft = useRoutineDraft();

  if (!ex) {
    return (
      <Screen>
        <ScreenHeader title="Exercise" back />
        <EmptyState icon="alert-circle" title="Exercise not found" />
      </Screen>
    );
  }

  const days = Object.keys(state.plans).map(Number).sort((a, b) => a - b);
  const addTo = (d: number) => {
    update((s) => {
      const plan = s.plans[d];
      if (plan.exercises.some((e) => e.exerciseId === ex.id)) return s;
      return {
        ...s,
        plans: {
          ...s.plans,
          [d]: { ...plan, exercises: [...plan.exercises, { exerciseId: ex.id, sets: ex.defaultSets, reps: ex.defaultReps, weightKg: 0 }] },
        },
      };
    });
    setAdded(d);
  };

  return (
    <Screen>
      <ScreenHeader title={ex.name} back />
      <FadeIn>
        <ExerciseVideo exercise={ex} />
        <Row gap={Spacing.sm} style={{ marginTop: Spacing.lg, flexWrap: 'wrap' }}>
          <Tag text={ex.difficulty} />
          <Tag text={`${ex.minutes} min`} />
          <Tag text={`${ex.defaultSets} × ${ex.defaultReps}`} />
          <Tag text={ex.equipment} />
        </Row>

        <Button
          title={draft.has(ex.id) ? 'Added to your new routine' : 'Add to routine'}
          icon={draft.has(ex.id) ? 'checkmark-circle' : 'add-circle'}
          variant={draft.has(ex.id) ? 'outline' : 'primary'}
          onPress={() => {
            tap();
            draft.toggle(ex.id);
          }}
          style={{ marginTop: Spacing.lg }}
        />
        {draft.ids.length > 0 && (
          <Pressable onPress={() => router.push({ pathname: '/routine/[id]', params: { id: 'new' } })} style={{ alignSelf: 'center', marginTop: Spacing.sm }} hitSlop={8}>
            <Txt variant="label" color="accent">{`Review routine (${draft.ids.length})`}</Txt>
          </Pressable>
        )}

        <SectionTitle title="Targeted Muscles" />
        <Row gap={Spacing.sm} style={{ flexWrap: 'wrap' }}>
          {ex.targets.map((t) => (
            <Tag key={t} text={t} accent />
          ))}
        </Row>

        <DottedPulse height={240} style={{ marginTop: Spacing.xl }} />

        <SectionTitle title="How to do it" />
        <Card style={{ gap: Spacing.md }}>
          {ex.steps.map((s, i) => (
            <Row key={i} style={{ alignItems: 'flex-start' }}>
              <View style={[styles.num, { backgroundColor: p.accentDim }]}>
                <Txt variant="caption" color="accent">{i + 1}</Txt>
              </View>
              <Txt variant="label" color="secondary" style={{ flex: 1 }}>{s}</Txt>
            </Row>
          ))}
        </Card>

        <SectionTitle title="Add to your plan" />
        {days.length === 0 ? (
          <Txt variant="label" color="secondary">Set your training days first in Profile &gt; Your Goals.</Txt>
        ) : (
          <Row gap={Spacing.sm} style={{ flexWrap: 'wrap' }}>
            {days.map((d) => {
              const has = state.plans[d].exercises.some((e) => e.exerciseId === ex.id);
              return (
                <Pressable
                  key={d}
                  disabled={has}
                  onPress={() => {
                    tap();
                    addTo(d);
                  }}
                  style={[styles.day, { borderColor: has ? p.accent : p.border, backgroundColor: has ? p.accentDim : p.card }]}>
                  <Txt variant="label" color={has ? 'accent' : 'primary'}>{`${has ? '✓ ' : '+ '}${DAY_SHORT[d]}`}</Txt>
                </Pressable>
              );
            })}
          </Row>
        )}
        {added != null && (
          <Button title="View plan" variant="outline" size="md" style={{ marginTop: Spacing.lg }} onPress={() => router.push({ pathname: '/plan/[day]', params: { day: String(added) } })} />
        )}
      </FadeIn>
    </Screen>
  );
}

function Tag({ text, accent }: { text: string; accent?: boolean }) {
  const p = usePalette();
  return (
    <View style={[styles.tag, { borderColor: accent ? p.accent : p.border, backgroundColor: accent ? p.accentDim : p.card }]}>
      <Txt variant="caption" color={accent ? 'accent' : 'secondary'}>{text}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: { borderWidth: 1, borderRadius: Radius.pill, paddingHorizontal: 12, paddingVertical: 5 },
  num: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  day: { borderWidth: 1, borderRadius: Radius.pill, paddingHorizontal: 16, paddingVertical: 9 },
});
