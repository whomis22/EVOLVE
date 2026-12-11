import { router } from 'expo-router';
import { useState } from 'react';

import { BodyAdjuster } from '@/components/body-adjuster';
import { OnboardingShell } from '@/components/onboarding-shell';
import { Field, Txt } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { dreamShapeFrom } from '@/lib/body';
import { useStore } from '@/store/store';

export default function DreamBody() {
  const { state, update } = useStore();
  const { profile } = state;
  const [dream, setDream] = useState(String(profile.dreamWeightKg ?? profile.currentWeightKg ?? ''));
  const n = Number(dream.replace(',', '.'));
  const ok = n >= 30 && n <= 300;
  const auto = dreamShapeFrom(profile.gender, profile.heightCm, ok ? n : profile.currentWeightKg, profile.goal);
  const shape = profile.dreamShape ?? auto;

  return (
    <OnboardingShell
      step={6}
      title="Your Dream Body"
      subtitle="Set your ideal physique"
      disabled={!ok}
      onNext={() => {
        update((s) => ({ ...s, profile: { ...s.profile, dreamWeightKg: Math.round(n * 10) / 10, dreamShape: shape } }));
        router.push('/onboarding/days');
      }}>
      <Field
        label="Dream weight"
        value={dream}
        onChangeText={(t) => {
          setDream(t);
          // Typing a new weight rebuilds the figure; +/- then fine-tunes it.
          update((s) => ({ ...s, profile: { ...s.profile, dreamShape: null } }));
        }}
        keyboardType="decimal-pad"
        suffix="kg"
        style={{ marginBottom: Spacing.lg }}
      />
      {dream !== '' && !ok ? <Txt variant="caption" color="danger">Enter a weight between 30 and 300 kg.</Txt> : null}
      <BodyAdjuster kind="dream" gender={profile.gender} shape={shape} onChange={(s) => update((st) => ({ ...st, profile: { ...st.profile, dreamShape: s } }))} />
    </OnboardingShell>
  );
}
