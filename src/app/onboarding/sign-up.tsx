import * as AppleAuthentication from 'expo-apple-authentication';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';

import { OnboardingShell } from '@/components/onboarding-shell';
import { Field, Txt } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { useStore } from '@/store/store';

export default function SignUp() {
  const { state, update } = useStore();
  const p = usePalette();
  const [name, setName] = useState(state.profile.name);
  const [email, setEmail] = useState(state.profile.email);
  const [appleUserId, setAppleUserId] = useState(state.profile.appleUserId ?? null);
  const [appleAvailable, setAppleAvailable] = useState(false);
  const [appleError, setAppleError] = useState<string | null>(null);

  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    AppleAuthentication.isAvailableAsync().then(setAppleAvailable).catch(() => setAppleAvailable(false));
  }, []);

  const emailOk = /^\S+@\S+\.\S+$/.test(email.trim());
  // Apple may hide or withhold the email after the first sign-in, so an Apple account only needs a name.
  const valid = name.trim().length > 0 && (emailOk || !!appleUserId);

  const save = (n: string, e: string, appleId: string | null) => {
    update((s) => ({ ...s, profile: { ...s.profile, name: n.trim(), email: e.trim(), appleUserId: appleId } }));
    router.push('/onboarding/profile');
  };

  const signInWithApple = async () => {
    setAppleError(null);
    try {
      const cred = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });
      // Apple only sends name and email the very first time someone signs in to the app.
      const appleName = cred.fullName ? AppleAuthentication.formatFullName(cred.fullName).trim() : '';
      const n = appleName || name;
      const e = cred.email ?? email;
      setAppleUserId(cred.user);
      setName(n);
      setEmail(e);
      if (n.trim()) save(n, e, cred.user);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'ERR_REQUEST_CANCELED') return;
      setAppleError('Sign in with Apple did not finish. Try again or use your email.');
    }
  };

  return (
    <OnboardingShell
      step={1}
      title="Create Account"
      subtitle="Join EVOLVED today"
      cta="Create Account"
      disabled={!valid}
      onNext={() => save(name, email, appleUserId)}>
      <View style={{ gap: Spacing.md }}>
        {appleAvailable ? (
          <>
            <AppleAuthentication.AppleAuthenticationButton
              buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_UP}
              buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE}
              cornerRadius={Radius.pill}
              style={{ width: '100%', height: 52 }}
              onPress={signInWithApple}
            />
            {appleError ? <Txt variant="caption" color="danger" align="center">{appleError}</Txt> : null}
            {appleUserId && !name.trim() ? (
              <Txt variant="caption" color="secondary" align="center">Signed in with Apple. Add your name to continue.</Txt>
            ) : null}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginVertical: Spacing.xs }}>
              <View style={{ flex: 1, height: 1, backgroundColor: p.border }} />
              <Txt variant="caption" color="muted">or</Txt>
              <View style={{ flex: 1, height: 1, backgroundColor: p.border }} />
            </View>
          </>
        ) : null}
        <Field icon="person-outline" placeholder="Full Name" value={name} onChangeText={setName} autoCapitalize="words" textContentType="name" />
        <Field icon="mail-outline" placeholder="Email Address" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" textContentType="emailAddress" />
        {email.length > 3 && !emailOk ? <Txt variant="caption" color="danger">Enter a valid email address.</Txt> : null}
        <Txt variant="caption" color="muted" align="center" style={{ marginTop: Spacing.md }}>
          Your account is saved on this phone for now. Syncing across devices comes with online accounts.
        </Txt>
      </View>
    </OnboardingShell>
  );
}
