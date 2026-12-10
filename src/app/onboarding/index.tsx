import { router } from 'expo-router';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { APP_NAME } from '@/components/brand';
import { DottedBody } from '@/components/dotted-body';
import { Button, Txt } from '@/components/ui';
import { Accents, MaxContentWidth, Spacing } from '@/constants/theme';
import { currentShapeFrom } from '@/lib/body';
import { useStore } from '@/store/store';

export default function Welcome() {
  const { state, update } = useStore();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const w = Math.min(width, MaxContentWidth);
  const figW = (w - Spacing.xl * 2) / 2;
  const figH = Math.min(height * 0.5, figW * 2.2);
  const returning = state.profile.name.length > 0;

  return (
    <View style={[styles.root, { paddingTop: insets.top + Spacing.xxl, paddingBottom: insets.bottom + Spacing.xl }]}>
      <Animated.View entering={FadeIn.duration(800)} style={{ alignItems: 'center' }}>
        <Txt variant="display" style={styles.wordmark}>{APP_NAME}</Txt>
        <Txt variant="label" color="secondary" style={{ letterSpacing: 2.5, marginTop: Spacing.sm }}>
          SEE WHAT YOU CAN BECOME.
        </Txt>
      </Animated.View>

      <Animated.View entering={FadeIn.duration(1200).delay(200)} style={styles.figs}>
        <DottedBody gender="female" shape={currentShapeFrom('female', null, null)} color={Accents.pink.accent} width={figW} height={figH} density={1500} />
        <DottedBody gender="male" shape={currentShapeFrom('male', null, null)} color={Accents.blue.accent} width={figW} height={figH} density={1500} sway={0.3} />
      </Animated.View>

      <Animated.View entering={FadeInUp.delay(500)} style={styles.bottom}>
        <Button title="Get Started" onPress={() => router.push('/onboarding/sign-up')} />
        {returning ? (
          <Pressable
            style={{ marginTop: Spacing.lg }}
            onPress={() => update((s) => ({ ...s, profile: { ...s.profile, onboarded: true } }))}>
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
