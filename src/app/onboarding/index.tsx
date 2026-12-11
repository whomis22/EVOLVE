import * as AppleAuthentication from 'expo-apple-authentication';
import { router } from 'expo-router';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { APP_NAME } from '@/components/brand';
import { DottedBody } from '@/components/dotted-body';
import { Button, Txt } from '@/components/ui';
import { Accents, MaxContentWidth, Spacing } from '@/constants/theme';
import { useAppleSignIn } from '@/lib/apple-sign-in';
import { suggestUsername } from '@/lib/username';
import { ATHLETIC } from '@/lib/body';
import { Radius } from '@/constants/theme';
import { useStore } from '@/store/store';

export default function Welcome() {
  const { state, update } = useStore();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const w = Math.min(width, MaxContentWidth);
  const figW = (w - Spacing.xl * 2) / 2;
  const figH = Math.min(height * 0.5, figW * 2.2);
  const returning = state.profile.name.length > 0;
  const apple = useAppleSignIn();

  // One tap with Apple ID (iCloud): signs a returning person straight back in,
  // or starts setup for someone new with their name and email filled in.
  const continueWithApple = async () => {
    const r = await apple.signIn();
    if (!r) return;
    const known = state.profile.appleUserId === r.user && state.profile.name.trim().length > 0;
    update((s) => ({
      ...s,
      profile: {
        ...s.profile,
        appleUserId: r.user,
        name: r.name || s.profile.name,
        email: r.email ?? s.profile.email,
        username: s.profile.username || suggestUsername(r.name || s.profile.name) || undefined,
        ...(known ? { onboarded: true, welcome: 'back' as const } : {}),
      },
    }));
    if (!known) router.push('/onboarding/sign-up');
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + Spacing.xxl, paddingBottom: insets.bottom + Spacing.xl }]}>
      <Animated.View entering={FadeIn.duration(800)} style={{ alignItems: 'center' }}>
        <Txt variant="display" style={styles.wordmark}>{APP_NAME}</Txt>
        <Txt variant="label" color="secondary" style={{ letterSpacing: 2.5, marginTop: Spacing.sm }}>
          SEE WHAT YOU CAN BECOME.
        </Txt>
      </Animated.View>

      <Animated.View entering={FadeIn.duration(1200).delay(200)} style={styles.figs}>
        <DottedBody gender="female" shape={ATHLETIC} color={Accents.pink.accent} width={figW} height={figH} density={3600} spin />
        <DottedBody gender="male" shape={ATHLETIC} color={Accents.blue.accent} width={figW} height={figH} density={3600} spin />
      </Animated.View>

      <Animated.View entering={FadeInUp.delay(500)} style={styles.bottom}>
        {apple.available ? (
          <>
            <AppleAuthentication.AppleAuthenticationButton
              buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
              buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE}
              cornerRadius={Radius.pill}
              style={{ width: '100%', height: 56, marginBottom: Spacing.md }}
              onPress={continueWithApple}
            />
            {apple.error ? <Txt variant="caption" color="danger" align="center" style={{ marginBottom: Spacing.sm }}>{apple.error}</Txt> : null}
          </>
        ) : null}
        <Button title={apple.available ? 'Sign up with email' : 'Get Started'} variant={apple.available ? 'outline' : 'primary'} onPress={() => router.push('/onboarding/sign-up')} />
        {returning ? (
          <Pressable
            style={{ marginTop: Spacing.lg }}
            onPress={() => update((s) => ({ ...s, profile: { ...s.profile, onboarded: true, welcome: 'back' } }))}>
            <Txt variant="label" color="secondary" align="center">
              Welcome back. <Txt variant="label" color="accent">{`Continue as ${state.profile.name}`}</Txt>
            </Txt>
          </Pressable>
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000', alignItems: 'center', justifyContent: 'space-between' },
  wordmark: { fontSize: 40, letterSpacing: 10, fontWeight: '300' },
  figs: { flexDirection: 'row' },
  bottom: { paddingHorizontal: Spacing.xl, maxWidth: MaxContentWidth, width: '100%', alignSelf: 'center' },
});
