import Ionicons from '@expo/vector-icons/Ionicons';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Type } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { tap, type IconName } from './ui';

export const APP_NAME = 'EVOLVED';

export function Logo({ size = 22, tagline }: { size?: number; tagline?: boolean }) {
  const p = usePalette();
  return (
    <View style={{ alignItems: 'flex-start' }}>
      <View style={styles.logoRow}>
        <View style={[styles.bar, { backgroundColor: p.accent, height: size * 0.9, shadowColor: p.accent }]} />
        <Text style={[styles.logo, { fontSize: size, letterSpacing: size * 0.22, color: p.text }]}>{APP_NAME}</Text>
      </View>
      {tagline && (
        <Text style={[Type.caption, { color: p.textSecondary, letterSpacing: 3, marginTop: 6 }]}>
          SEE WHAT YOU CAN BECOME.
        </Text>
      )}
    </View>
  );
}

const TAB_ICONS: Record<string, { on: IconName; off: IconName; label: string }> = {
  index: { on: 'home', off: 'home-outline', label: 'Home' },
  workouts: { on: 'barbell', off: 'barbell-outline', label: 'Workouts' },
  health: { on: 'heart', off: 'heart-outline', label: 'Health' },
  profile: { on: 'person', off: 'person-outline', label: 'Profile' },
};

export function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.tabBar,
        { backgroundColor: 'rgba(10,10,12,0.96)', borderTopColor: p.border, paddingBottom: Math.max(insets.bottom, 10) },
      ]}>
      {state.routes.map((route, i) => {
        const meta = TAB_ICONS[route.name];
        if (!meta) return null;
        const focused = state.index === i;
        const color = focused ? p.accent : p.textMuted;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={meta.label}
            onPress={() => {
              tap();
              navigateToTab(route.key);
            }}
            style={styles.tab}>
            <Ionicons name={focused ? meta.on : meta.off} size={22} color={color} />
            <Text style={[Type.caption, { color, fontSize: 10 }]}>{meta.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  bar: { width: 4, borderRadius: 2, shadowOpacity: 0.9, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } },
  logo: { fontWeight: '800' },
  tabBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingTop: 10,
  },
  tab: { flex: 1, alignItems: 'center', gap: 3 },
});
