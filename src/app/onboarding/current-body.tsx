import { router } from 'expo-router';

import { BodyAdjuster } from '@/components/body-adjuster';
import { OnboardingShell } from '@/components/onboarding-shell';
import { Txt } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { currentShapeFrom } from '@/lib/body';
import { useStore } from '@/store/store';

export default function CurrentBody() {
  const { state, update } = useStore();
  const { profile } = state;
  const shape = profile.currentShape ?? currentShapeFrom(profile.gender, profile.heightCm, profile.currentWeightKg);
  return (
    <OnboardingShell step={4} title="Your Current Body" subtitle="Review and confirm" onNext={() => router.push('/onboarding/goal')}>
      <BodyAdjuster gender={profile.gender} shape={shape} onChange={(s) => update((st) => ({ ...st, profile: { ...st.profile, currentShape: s } }))} />
      <Txt variant="caption" color="muted" align="center" style={{ marginTop: Spacing.md }}>
        Built from your height and weight. Use + and − until it looks like you, and drag to rotate.
      </Txt>
    </OnboardingShell>
  );
}
