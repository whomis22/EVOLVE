import { router } from 'expo-router';

import { OnboardingShell } from '@/components/onboarding-shell';
import { GoalPicker } from '@/components/pickers';
import { useStore } from '@/store/store';

export default function Goal() {
  const { state, update } = useStore();
  return (
    <OnboardingShell
      step={5}
      title="Your Goal"
      subtitle="What do you want to achieve?"
      disabled={!state.profile.goal}
      onNext={() => router.push('/onboarding/dream-body')}>
      <GoalPicker value={state.profile.goal} onChange={(g) => update((s) => ({ ...s, profile: { ...s.profile, goal: g, dreamShape: null } }))} />
    </OnboardingShell>
  );
}
