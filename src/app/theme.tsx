import { router } from 'expo-router';
import { useState } from 'react';

import { ThemeChooser } from '@/components/theme-chooser';
import { Button, Screen, ScreenHeader } from '@/components/ui';
import { Spacing, type AccountTheme } from '@/constants/theme';
import { useStore } from '@/store/store';

export default function ThemeScreen() {
  const { state, update } = useStore();
  const [theme, setTheme] = useState<AccountTheme>(state.profile.theme);
  return (
    <Screen>
      <ScreenHeader title="Choose Theme" subtitle="Select your preferred theme" back />
      <ThemeChooser value={theme} onChange={setTheme} />
      <Button
        title="Apply"
        style={{ marginTop: Spacing.xxl }}
        onPress={() => {
          update((s) => ({ ...s, profile: { ...s.profile, theme } }));
          router.back();
        }}
      />
    </Screen>
  );
}
