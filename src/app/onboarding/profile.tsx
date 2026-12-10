import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { OnboardingShell } from '@/components/onboarding-shell';
import { Txt, tap } from '@/components/ui';
import { Accents, Radius, Spacing, type AccountTheme } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { useStore } from '@/store/store';
import type { Gender } from '@/store/types';

export default function ProfileSetup() {
  const { state, update } = useStore();
  const p = usePalette();
  const { gender, theme } = state.profile;

  const setGender = (g: Gender) =>
    update((s) => ({ ...s, profile: { ...s.profile, gender: g, theme: g === 'female' ? 'pink' : 'blue' } }));
  const setTheme = (t: AccountTheme) => update((s) => ({ ...s, profile: { ...s.profile, theme: t } }));

  return (
    <OnboardingShell step={2} title="Your Profile" subtitle="Let's personalise your experience" onNext={() => router.push('/onboarding/measurements')}>
      <View style={styles.row}>
        {(['female', 'male'] as const).map((g) => {
          const on = gender === g;
          return (
            <Pressable
              key={g}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              onPress={() => {
                tap();
                setGender(g);
              }}
              style={[styles.option, { borderColor: on ? p.accent : p.border, backgroundColor: on ? p.accentDim : p.card }]}>
              <Ionicons name={g === 'female' ? 'woman' : 'man'} size={44} color={on ? p.accent : p.textSecondary} />
              <Txt variant="label" color={on ? 'primary' : 'secondary'}>{g === 'female' ? 'Female' : 'Male'}</Txt>
            </Pressable>
          );
        })}
      </View>

      <Txt variant="heading" style={{ marginTop: Spacing.xxl, marginBottom: Spacing.md }}>Choose Theme</Txt>
      <View style={styles.row}>
        {(['pink', 'blue'] as const).map((t) => {
          const on = theme === t;
          const c = Accents[t].accent;
          return (
            <Pressable
              key={t}
              accessibilityRole="radio"
              accessibilityLabel={t}
              accessibilityState={{ checked: on }}
              onPress={() => {
                tap();
                setTheme(t);
              }}
              style={[styles.swatchWrap, { borderColor: on ? c : 'transparent' }]}>
              <View style={[styles.swatch, { backgroundColor: c, shadowColor: c }]} />
              <Txt variant="caption" color="secondary">{t === 'pink' ? 'Pink' : 'Blue'}</Txt>
            </Pressable>
          );
        })}
      </View>
      <Txt variant="caption" color="muted" align="center" style={{ marginTop: Spacing.md }}>
        Women's accounts default to pink and men's to blue. You can change it later in Settings.
      </Txt>
    </OnboardingShell>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.md, justifyContent: 'center' },
  option: { flex: 1, alignItems: 'center', gap: Spacing.sm, borderWidth: 1.5, borderRadius: Radius.lg, paddingVertical: Spacing.xl },
  swatchWrap: { alignItems: 'center', gap: 6, borderWidth: 2, borderRadius: Radius.lg, padding: Spacing.md },
  swatch: { width: 52, height: 52, borderRadius: 26, shadowOpacity: 0.8, shadowRadius: 12, shadowOffset: { width: 0, height: 0 } },
});
