import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { OnboardingShell } from '@/components/onboarding-shell';
import { Field, Txt } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useStore } from '@/store/store';

export default function SignUp() {
  const { state, update } = useStore();
  const [name, setName] = useState(state.profile.name);
  const [email, setEmail] = useState(state.profile.email);
  const emailOk = /^\S+@\S+\.\S+$/.test(email.trim());
  const valid = name.trim().length > 0 && emailOk;

  return (
    <OnboardingShell
      step={1}
      title="Create Account"
      subtitle="Join EVOLVE today"
      cta="Create Account"
      disabled={!valid}
      onNext={() => {
        update((s) => ({ ...s, profile: { ...s.profile, name: name.trim(), email: email.trim() } }));
        router.push('/onboarding/profile');
      }}>
      <View style={{ gap: Spacing.md }}>
        <Field icon="person-outline" placeholder="Full Name" value={name} onChangeText={setName} autoCapitalize="words" textContentType="name" />
        <Field icon="mail-outline" placeholder="Email Address" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" textContentType="emailAddress" />
        {email.length > 3 && !emailOk ? <Txt variant="caption" color="danger">Enter a valid email address.</Txt> : null}
        <Txt variant="caption" color="muted" align="center" style={{ marginTop: Spacing.md }}>
          Your account is saved on this phone for now. Sign in with Apple and Google will be added with online accounts.
        </Txt>
      </View>
    </OnboardingShell>
  );
}
