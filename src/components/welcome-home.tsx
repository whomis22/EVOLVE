import { Modal, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { APP_NAME } from '@/components/brand';
import { DottedBody } from '@/components/dotted-body';
import { Button, Txt } from '@/components/ui';
import { YourBody } from '@/components/your-body';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { ATHLETIC } from '@/lib/body';
import { useStore } from '@/store/store';

/**
 * A warm greeting shown once after setup ("Welcome home") or after signing
 * back in ("Welcome back home"), so the app feels like the person's own place.
 */
export function WelcomeHome() {
  const { state, update } = useStore();
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const kind = state.profile.welcome;
  if (!kind) return null;

  // Greet people by the username they chose, or their first name.
  const first = state.profile.username?.trim() || state.profile.name.trim().split(/\s+/)[0];
  const who = first ? `, ${first}` : '';
  const figH = Math.min(height * 0.42, 380);
  const figW = figH * (700 / 1416);
  const close = () => update((s) => ({ ...s, profile: { ...s.profile, welcome: null } }));

  const title = kind === 'new' ? `Welcome home${who}.` : `Welcome back home${who}.`;
  const lines =
    kind === 'new'
      ? [
          `This is your space now. ${APP_NAME} was made for you, your body, your pace and your goals.`,
          'Every rep, every rest day and every small win counts here. We are so glad you came.',
        ]
      : ['We kept everything just as you left it.', 'Your plan, your progress and your dream body are right here waiting for you.'];

  return (
    <Modal visible animationType="fade" transparent onRequestClose={close} statusBarTranslucent>
      <View style={[styles.root, { backgroundColor: p.background, paddingTop: insets.top + Spacing.xl, paddingBottom: insets.bottom + Spacing.xl }]}>
        <Animated.View entering={FadeIn.duration(1000)} style={{ alignItems: 'center' }}>
          {state.profile.scanFigure ? (
            <YourBody kind="current" width={Math.min(figW, width * 0.6)} height={figH} />
          ) : (
            <DottedBody gender={state.profile.gender} shape={ATHLETIC} color={p.accent} width={Math.min(figW, width * 0.6)} height={figH} spin />
          )}
        </Animated.View>
        <Animated.View entering={FadeInUp.delay(400).duration(700)} style={styles.text}>
          <Txt variant="display" align="center" style={{ fontSize: 32, lineHeight: 38 }}>{title}</Txt>
          {lines.map((l) => (
            <Txt key={l} variant="body" color="secondary" align="center" style={{ marginTop: Spacing.sm }}>{l}</Txt>
          ))}
        </Animated.View>
        <Animated.View entering={FadeInUp.delay(800)} style={[styles.text, { alignItems: 'stretch' }]}>
          <Button title={kind === 'new' ? "Let's begin" : "Let's keep going"} trailingIcon="chevron-forward" onPress={close} />
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.xl },
  text: { width: '100%', maxWidth: MaxContentWidth, alignItems: 'center' },
});
