import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MaxContentWidth, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { Button, FadeIn, IconButton, Txt } from './ui';

export const ONBOARDING_STEPS = 8;

export function OnboardingShell({
  step,
  title,
  subtitle,
  children,
  cta = 'Continue',
  onNext,
  disabled,
  secondary,
  scroll = true,
}: {
  step: number;
  title: string;
  subtitle?: string;
  children: ReactNode;
  cta?: string;
  onNext: () => void;
  disabled?: boolean;
  secondary?: ReactNode;
  scroll?: boolean;
}) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const body = (
    <FadeIn>
      <Txt variant="title" align="center">{title}</Txt>
      {subtitle ? (
        <Txt variant="label" color="secondary" align="center" style={{ marginTop: 4 }}>
          {subtitle}
        </Txt>
      ) : null}
      <View style={{ marginTop: Spacing.xxl }}>{children}</View>
    </FadeIn>
  );
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[styles.root, { backgroundColor: p.background }]}>
      <View style={[styles.top, { paddingTop: insets.top + Spacing.sm }]}>
        <IconButton name="arrow-back" plain label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/onboarding'))} />
        <View style={styles.dots}>
          {Array.from({ length: ONBOARDING_STEPS }, (_, i) => (
            <View key={i} style={[styles.dot, { backgroundColor: i < step ? p.accent : p.border, width: i === step - 1 ? 18 : 6 }]} />
          ))}
        </View>
        <View style={{ width: 40 }} />
      </View>
      {scroll ? (
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {body}
        </ScrollView>
      ) : (
        <View style={[styles.scroll, { flex: 1 }]}>{body}</View>
      )}
      <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing.lg }]}>
        <Button title={cta} onPress={onNext} disabled={disabled} />
        {secondary}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.lg },
  dots: { flexDirection: 'row', gap: 5, alignItems: 'center' },
  dot: { height: 6, borderRadius: 3 },
  scroll: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.xl, paddingBottom: Spacing.xl, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  footer: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.sm, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', gap: Spacing.sm },
});
