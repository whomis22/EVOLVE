import { router } from 'expo-router';
import { Pressable } from 'react-native';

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
        {profile.scanFigure
          ? 'Your own outline from your scan, front-on. We keep only this drawing, never the photo.'
          : "Scan your body and this becomes your own shape. Until then it's the EVOLVED figure."}
      </Txt>
      <Pressable onPress={() => router.push({ pathname: '/scan', params: { next: '/onboarding/current-body' } })} style={{ alignSelf: 'center', marginTop: Spacing.sm }} hitSlop={8}>
        <Txt variant="label" color="accent">{profile.scanFigure ? 'Rescan' : 'Scan my body'}</Txt>
      </Pressable>
    </OnboardingShell>
  );
}
