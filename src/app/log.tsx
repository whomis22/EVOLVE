import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Field, Row, Screen, ScreenHeader, Segmented, Txt } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { dayKey } from '@/lib/dates';
import { useStore } from '@/store/store';

type Kind = 'weight' | 'heart' | 'steps' | 'sleep' | 'goals';

const RULES: Record<Exclude<Kind, 'goals'>, { label: string; unit: string; min: number; max: number }> = {
  weight: { label: 'Weight', unit: 'kg', min: 30, max: 300 },
  heart: { label: 'Resting heart rate', unit: 'bpm', min: 30, max: 220 },
  steps: { label: 'Steps today', unit: 'steps', min: 0, max: 100000 },
  sleep: { label: 'Sleep last night', unit: 'hours', min: 0, max: 16 },
};

export default function LogScreen() {
  const params = useLocalSearchParams<{ kind?: Kind }>();
  const [kind, setKind] = useState<Kind>(params.kind ?? 'weight');

  return (
    <Screen>
      <ScreenHeader title={kind === 'goals' ? 'Health Goals' : 'Log health data'} back />
      {kind !== 'goals' && (
        <Segmented
          value={kind}
          onChange={setKind}
          style={{ marginBottom: Spacing.xl }}
          options={[
            { value: 'weight', label: 'Weight' },
            { value: 'heart', label: 'Heart' },
            { value: 'steps', label: 'Steps' },
            { value: 'sleep', label: 'Sleep' },
          ]}
        />
      )}
      {kind === 'goals' ? <GoalsForm /> : <EntryForm key={kind} kind={kind} />}
    </Screen>
  );
}

function EntryForm({ kind }: { kind: Exclude<Kind, 'goals'> }) {
  const { update } = useStore();
  const [value, setValue] = useState('');
  const rule = RULES[kind];
  const n = Number(value.replace(',', '.'));
  const valid = value !== '' && !Number.isNaN(n) && n >= rule.min && n <= rule.max;

  const save = () => {
    const today = dayKey();
    update((s) => {
      const h = { ...s.health };
      if (kind === 'weight') {
        h.weights = [...h.weights.filter((w) => w.date !== today), { date: today, value: Math.round(n * 10) / 10, source: 'manual' }];
      } else if (kind === 'heart') {
        h.heartRate = [...h.heartRate, { date: new Date().toISOString(), value: Math.round(n), source: 'manual' }];
      } else if (kind === 'steps') {
        h.steps = { ...h.steps, [today]: { date: today, value: Math.round(n), source: 'manual' } };
      } else {
        h.sleep = { ...h.sleep, [today]: { date: today, value: Math.round(n * 60), source: 'manual' } };
      }
      return { ...s, health: h };
    });
    router.back();
  };

  return (
    <View style={{ gap: Spacing.md }}>
      <Field label={rule.label} value={value} onChangeText={setValue} keyboardType="decimal-pad" suffix={rule.unit} autoFocus />
      {value !== '' && !valid && (
        <Txt variant="caption" color="danger">{`Enter a value between ${rule.min} and ${rule.max} ${rule.unit}.`}</Txt>
      )}
      <Card>
        <Txt variant="caption" color="secondary">
          Saved as a manual entry for today. Readings from Apple Health are labelled separately.
        </Txt>
      </Card>
      <Button title="Save" onPress={save} disabled={!valid} />
    </View>
  );
}

function GoalsForm() {
  const { state, update } = useStore();
  const g = state.health.goals;
  const [steps, setSteps] = useState(String(g.steps));
  const [water, setWater] = useState(String(g.waterMl));
  const [sleep, setSleep] = useState(String(g.sleepMin / 60));
  const s = Number(steps), w = Number(water), sl = Number(sleep);
  const valid = s >= 1000 && s <= 50000 && w >= 500 && w <= 6000 && sl >= 4 && sl <= 12;
  return (
    <View style={{ gap: Spacing.lg }}>
      <Field label="Daily steps" value={steps} onChangeText={setSteps} keyboardType="number-pad" suffix="steps" />
      <Field label="Daily water" value={water} onChangeText={setWater} keyboardType="number-pad" suffix="ml" />
      <Field label="Sleep" value={sleep} onChangeText={setSleep} keyboardType="decimal-pad" suffix="hours" />
      {!valid && <Txt variant="caption" color="danger">Steps 1,000–50,000, water 500–6,000 ml, sleep 4–12 hours.</Txt>}
      <Row>
        <Button
          title="Save goals"
          disabled={!valid}
          style={{ flex: 1 }}
          onPress={() => {
            update((st) => ({ ...st, health: { ...st.health, goals: { steps: Math.round(s), waterMl: Math.round(w), sleepMin: Math.round(sl * 60) } } }));
            router.back();
          }}
        />
      </Row>
    </View>
  );
}
