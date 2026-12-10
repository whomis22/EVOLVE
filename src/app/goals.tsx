import { router } from 'expo-router';
import { useState } from 'react';

import { DayPicker, GoalPicker, LevelPicker } from '@/components/pickers';
import { Button, Card, Field, Row, Screen, ScreenHeader, SectionTitle, Txt } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { dreamShapeFrom } from '@/lib/body';
import { planFromTemplate } from '@/store/defaults';
import { useStore } from '@/store/store';
import type { FitnessGoal } from '@/data/programs';

export default function GoalsScreen() {
  const { state, update } = useStore();
  const { profile } = state;
  const [goal, setGoal] = useState<FitnessGoal | null>(profile.goal);
  const [dream, setDream] = useState(profile.dreamWeightKg != null ? String(profile.dreamWeightKg) : '');
  const [days, setDays] = useState<number[]>(profile.trainingDays);
  const [level, setLevel] = useState(profile.level);
  const dreamNum = Number(dream.replace(',', '.'));
  const dreamValid = dream === '' || (dreamNum >= 30 && dreamNum <= 300);
  const removed = profile.trainingDays.filter((d) => !days.includes(d));

  const save = () => {
    update((s) => {
      const plans: typeof s.plans = {};
      const fallback = ['full-body', 'lower-body', 'upper-body', 'glute-focus', 'core-burn'];
      days.forEach((d, i) => {
        plans[d] = s.plans[d] ?? planFromTemplate(fallback[i % fallback.length]);
      });
      const dreamWeightKg = dream === '' ? null : Math.round(dreamNum * 10) / 10;
      const goalChanged = goal !== s.profile.goal || dreamWeightKg !== s.profile.dreamWeightKg;
      return {
        ...s,
        plans,
        profile: {
          ...s.profile,
          goal,
          level,
          trainingDays: days,
          dreamWeightKg,
          // Rebuild the dream figure when the goal or dream weight changes.
          dreamShape: goalChanged ? dreamShapeFrom(s.profile.gender, s.profile.heightCm, dreamWeightKg, goal) : s.profile.dreamShape,
        },
      };
    });
    router.back();
  };

  return (
    <Screen>
      <ScreenHeader title="Your Goals" back />
      <Txt variant="heading" style={{ marginBottom: Spacing.md }}>Fitness goal</Txt>
      <GoalPicker value={goal} onChange={setGoal} />

      <SectionTitle title="Dream weight" />
      <Field value={dream} onChangeText={setDream} keyboardType="decimal-pad" placeholder="e.g. 58" suffix="kg" />
      {!dreamValid && <Txt variant="caption" color="danger" style={{ marginTop: 4 }}>Enter a weight between 30 and 300 kg.</Txt>}

      <SectionTitle title="Training days" />
      <DayPicker value={days} onChange={setDays} />
      <Txt variant="caption" color="secondary" style={{ marginTop: Spacing.sm }}>
        {`Weekly goal: ${days.length} workout${days.length === 1 ? '' : 's'}`}
      </Txt>
      {removed.length > 0 && (
        <Card style={{ marginTop: Spacing.md }}>
          <Txt variant="caption" color="secondary">Removing a day also removes the workout planned for it.</Txt>
        </Card>
      )}

      <SectionTitle title="Fitness level" />
      <LevelPicker value={level} onChange={setLevel} />

      <Row style={{ marginTop: Spacing.xxl }}>
        <Button title="Save" onPress={save} disabled={!dreamValid} style={{ flex: 1 }} />
      </Row>
    </Screen>
  );
}
