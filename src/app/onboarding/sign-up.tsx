import * as AppleAuthentication from 'expo-apple-authentication';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { OnboardingShell } from '@/components/onboarding-shell';
import { Field, Txt } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { useAppleSignIn } from '@/lib/apple-sign-in';
import { cleanUsername, suggestUsername, USERNAME_RULE, usernameOk } from '@/lib/username';
import { useStore } from '@/store/store';

export default function SignUp() {
  const { state, update } = useStore();
  const p = usePalette();
  const [name, setName] = useState(state.profile.name);
  const [email, setEmail] = useState(state.profile.email);
  const [appleUserId, setAppleUserId] = useState(state.profile.appleUserId ?? null);
  const [username, setUsername] = useState(state.profile.username ?? '');
  const [usernameTouched, setUsernameTouched] = useState(!!state.profile.username);
  // Until the person types their own, suggest one from their name.
  const handle = usernameTouched ? username : suggestUsername(name);
  const apple = useAppleSignIn();
  const appleAvailable = apple.available;
  const appleError = apple.error;

  const emailOk = /^\S+@\S+\.\S+$/.test(email.trim());
  // Apple may hide or withhold the email after the first sign-in, so an Apple account only needs a name.
  const valid = name.trim().length > 0 && (emailOk || !!appleUserId) && usernameOk(handle);

  const save = (n: string, e: string, appleId: string | null) => {
    const u = usernameTouched ? handle : suggestUsername(n);
    update((s) => ({ ...s, profile: { ...s.profile, name: n.trim(), email: e.trim(), appleUserId: appleId, username: usernameOk(u) ? u : s.profile.username } }));
    router.push('/onboarding/profile');
  };

  const signInWithApple = async () => {
    const r = await apple.signIn();
    if (!r) return;
    const n = r.name || name;
    const e = r.email ?? email;
    setAppleUserId(r.user);
    setName(n);
    setEmail(e);
    if (n.trim()) save(n, e, r.user);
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
            <Txt variant="label" align="center">Fastest: use your Apple ID (iCloud)</Txt>
            <AppleAuthentication.AppleAuthenticationButton
              buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
              buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE}
              cornerRadius={Radius.pill}
              style={{ width: '100%', height: 56 }}
              onPress={signInWithApple}
            />
            {appleError ? <Txt variant="caption" color="danger" align="center">{appleError}</Txt> : null}
            {appleUserId && !name.trim() ? (
              <Txt variant="caption" color="secondary" align="center">Signed in with Apple. Add your name to continue.</Txt>
            ) : null}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginVertical: Spacing.xs }}>
              <View style={{ flex: 1, height: 1, backgroundColor: p.border }} />
              <Txt variant="caption" color="muted">or use your email</Txt>
              <View style={{ flex: 1, height: 1, backgroundColor: p.border }} />
            </View>
          </>
        ) : null}
        <Field icon="person-outline" placeholder="Full Name" value={name} onChangeText={setName} autoCapitalize="words" textContentType="name" />
        <Field
          icon="at-outline"
          placeholder="Username"
          value={handle}
          onChangeText={(t) => {
            setUsernameTouched(true);
            setUsername(cleanUsername(t));
          }}
          autoCapitalize="none"
          autoCorrect={false}
          textContentType="username"
        />
        <Txt variant="caption" color={handle.length > 0 && !usernameOk(handle) ? 'danger' : 'muted'} style={{ marginTop: -Spacing.sm }}>
          {`Pick the name people see. ${USERNAME_RULE}.`}
        </Txt>
        <Field icon="mail-outline" placeholder="Email Address" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" textContentType="emailAddress" />
        {email.length > 3 && !emailOk ? <Txt variant="caption" color="danger">Enter a valid email address.</Txt> : null}
        <Txt variant="caption" color="muted" align="center" style={{ marginTop: Spacing.md }}>
          Your account is saved on this phone for now. Syncing across devices comes with online accounts.
        </Txt>
      </View>
    </OnboardingShell>
  );
}
