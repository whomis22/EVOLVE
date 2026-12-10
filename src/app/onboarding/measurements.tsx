import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { OnboardingShell } from '@/components/onboarding-shell';
import { Field, Txt } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { currentShapeFrom } from '@/lib/body';
import { dayKey } from '@/lib/dates';
import { useStore } from '@/store/store';

export default function Measurements() {
  const { state, update } = useStore();
  const [height, setHeight] = useState(state.profile.heightCm ? String(state.profile.heightCm) : '');
  const [weight, setWeight] = useState(state.profile.currentWeightKg ? String(state.profile.currentWeightKg) : '');
  const h = Number(height);
  const w = Number(weight.replace(',', '.'));
  const hOk = h >= 100 && h <= 250;
  const wOk = w >= 30 && w <= 300;

  return (
    <OnboardingShell
      step={3}
      title="Your Measurements"
      subtitle="Enter your current stats"
      disabled={!hOk || !wOk}
      onNext={() => {
        const kg = Math.round(w * 10) / 10;
        update((s) => ({
          ...s,
          profile: {
            ...s.profile,
            heightCm: Math.round(h),
            currentWeightKg: kg,
            currentShape: currentShapeFrom(s.profile.gender, Math.round(h), kg),
          },
          health: {
            ...s.health,
            weights: [...s.health.weights.filter((x) => x.date !== dayKey()), { date: dayKey(), value: kg, source: 'manual' }],
          },
        }));
        router.push({ pathname: '/scan', params: { next: '/onboarding/current-body' } });
      }}>
      <View style={{ gap: Spacing.lg }}>
        <Field label="Height" value={height} onChangeText={setHeight} keyboardType="number-pad" suffix="cm" placeholder="165" />
        {height !== '' && !hOk ? <Txt variant="caption" color="danger">Enter a height between 100 and 250 cm.</Txt> : null}
        <Field label="Weight" value={weight} onChangeText={setWeight} keyboardType="decimal-pad" suffix="kg" placeholder="60" />
        {weight !== '' && !wOk ? <Txt variant="caption" color="danger">Enter a weight between 30 and 300 kg.</Txt> : null}
        <Txt variant="caption" color="muted" align="center">Next, you'll scan your body with the camera.</Txt>
      </View>
    </OnboardingShell>
  );
}
