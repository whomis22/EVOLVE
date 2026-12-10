import { router } from 'expo-router';

import { OnboardingShell } from '@/components/onboarding-shell';
import { DayPicker, LevelPicker } from '@/components/pickers';
import { SectionTitle, Txt } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useStore } from '@/store/store';

export default function Days() {
  const { state, update } = useStore();
  const { trainingDays, level } = state.profile;
  return (
    <OnboardingShell
      step={7}
      title="Your Training Days"
      subtitle="Pick the days you want to work out"
      disabled={trainingDays.length === 0}
      onNext={() => router.push('/onboarding/recommendations')}>
      <DayPicker value={trainingDays} onChange={(d) => update((s) => ({ ...s, profile: { ...s.profile, trainingDays: d } }))} />
      <Txt variant="caption" color="secondary" align="center" style={{ marginTop: Spacing.md }}>
        {`${trainingDays.length} workout${trainingDays.length === 1 ? '' : 's'} a week`}
      </Txt>
      <SectionTitle title="Your fitness level" />
      <LevelPicker value={level} onChange={(l) => update((s) => ({ ...s, profile: { ...s.profile, level: l } }))} />
    </OnboardingShell>
  );
}
