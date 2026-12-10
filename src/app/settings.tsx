import Ionicons from '@expo/vector-icons/Ionicons';
import * as Application from 'expo-application';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Alert, Linking, Platform, Pressable, StyleSheet, View } from 'react-native';

import { APP_NAME } from '@/components/brand';
import { Button, Card, FadeIn, Row, Screen, ScreenHeader, Stepper, Toggle, Txt, tap, type IconName } from '@/components/ui';
import { PRIVACY_URL, SUPPORT_URL, TERMS_URL } from '@/constants/legal';
import { Radius, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { requestReminderPermission } from '@/lib/reminders';
import { useStore } from '@/store/store';

function confirm(title: string, message: string, onYes: () => void) {
  if (Platform.OS === 'web') {
    // eslint-disable-next-line no-alert
    if (window.confirm(`${title}\n\n${message}`)) onYes();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Continue', style: 'destructive', onPress: onYes },
  ]);
}

export default function SettingsScreen() {
  const { state, update, reset } = useStore();
  const p = usePalette();
  const [open, setOpen] = useState<string | null>(null);
  const { profile, settings, health } = state;

  const setSetting = <K extends keyof typeof settings>(k: K, v: (typeof settings)[K]) =>
    update((s) => ({ ...s, settings: { ...s.settings, [k]: v } }));

  // Turning on notifications or reminders asks iOS for permission first.
  const setAlert = async (k: 'notifications' | 'workoutReminders', v: boolean) => {
    if (v && Platform.OS !== 'web' && !(await requestReminderPermission())) {
      Alert.alert('Notifications are off', `Allow notifications for ${APP_NAME} in Settings to get workout reminders.`, [
        { text: 'Not now', style: 'cancel' },
        { text: 'Open Settings', onPress: () => Linking.openSettings() },
      ]);
      return;
    }
    setSetting(k, v);
    if (v && k === 'workoutReminders' && !settings.notifications) setSetting('notifications', true);
  };

  const pickPhoto = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7 });
    if (!res.canceled && res.assets[0]) {
      const uri = res.assets[0].uri;
      update((s) => ({ ...s, profile: { ...s.profile, avatarUri: uri } }));
    }
  };

  const toggle = (id: string) => setOpen((o) => (o === id ? null : id));

  return (
    <Screen>
      <ScreenHeader title="Settings" back />
      <FadeIn>
        <View style={{ gap: Spacing.sm }}>
          <SettingRow icon="person-outline" label="Account Information" value={profile.name} onPress={() => router.push('/edit-profile')} />
          <SettingRow icon="create-outline" label="Edit Name" onPress={() => router.push('/edit-profile')} />
          <SettingRow icon="image-outline" label="Profile Picture" value={profile.avatarUri ? 'Change' : 'Add'} onPress={pickPhoto} />
          <SettingRow icon="color-palette-outline" label="Theme" value={profile.theme === 'pink' ? 'Pink' : 'Blue'} onPress={() => router.push('/theme')} />
          <SettingRow icon="notifications-outline" label="Notifications" right={<Toggle value={settings.notifications} onChange={(v) => setAlert('notifications', v)} />} />
          <SettingRow
            icon="alarm-outline"
            label="Workout Reminders"
            value={settings.workoutReminders ? `On · ${settings.reminderHour}:00` : 'Off'}
            expanded={open === 'reminders'}
            onPress={() => toggle('reminders')}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Txt variant="label" color="secondary">Remind me on training days</Txt>
              <Toggle value={settings.workoutReminders} onChange={(v) => setAlert('workoutReminders', v)} />
            </Row>
            <Row style={{ justifyContent: 'space-between', marginTop: Spacing.md }}>
              <Txt variant="label" color="secondary">Time</Txt>
              <Stepper value={settings.reminderHour} min={5} max={22} onChange={(v) => setSetting('reminderHour', v)} format={(v) => `${v}:00`} />
            </Row>
          </SettingRow>
          <SettingRow icon="heart-outline" label="Health Preferences" expanded={open === 'health'} onPress={() => toggle('health')}>
            <Row style={{ justifyContent: 'space-between' }}>
              <View style={{ flex: 1 }}>
                <Txt variant="label">Apple Health</Txt>
                <Txt variant="caption" color="secondary">
                  {Platform.OS === 'ios'
                    ? 'Apple Health syncing is coming in a future update. Everything you see now is entered by you.'
                    : 'Apple Health is only available on iPhone.'}
                </Txt>
              </View>
              <Txt variant="caption" color="muted">Coming soon</Txt>
            </Row>
            <Button title="Edit health goals" variant="outline" size="md" onPress={() => router.push({ pathname: '/log', params: { kind: 'goals' } })} style={{ marginTop: Spacing.md }} />
          </SettingRow>
          <SettingRow icon="lock-closed-outline" label="Privacy & Data" expanded={open === 'privacy'} onPress={() => toggle('privacy')}>
            <Txt variant="caption" color="secondary">
              Your data is stored on this device. Body scan photos are never saved: only the dotted figure is kept.
            </Txt>
            <Txt variant="caption" color="secondary" style={{ marginTop: Spacing.sm }}>
              {APP_NAME} has no ads, no tracking and no analytics. Nothing is sent to our servers.
            </Txt>
            <Button title="Privacy Policy" variant="outline" size="md" style={{ marginTop: Spacing.md }} onPress={() => Linking.openURL(PRIVACY_URL)} />
            <Button title="Terms of Use" variant="outline" size="md" style={{ marginTop: Spacing.sm }} onPress={() => Linking.openURL(TERMS_URL)} />
          </SettingRow>
          <SettingRow icon="help-circle-outline" label="Help & Support" expanded={open === 'help'} onPress={() => toggle('help')}>
            <Faq q="How is my dotted body made?" a="Your figure shows your current body next to your dream body. Update your weight and goal any time in Profile." />
            <Faq q="How do points work?" a="You earn 100 points per completed workout and 10 per completed set." />
            <Faq q="Can I change my training days?" a="Yes. Go to Profile > Your Goals, or Workouts > Yours > Edit days." />
            <Button title="Contact Support" variant="outline" size="md" style={{ marginTop: Spacing.md }} onPress={() => Linking.openURL(SUPPORT_URL)} />
          </SettingRow>
          <SettingRow icon="information-circle-outline" label={`About ${APP_NAME}`} expanded={open === 'about'} onPress={() => toggle('about')}>
            <Txt variant="label">{APP_NAME}</Txt>
            <Txt variant="caption" color="secondary">See what you can become.</Txt>
            <Txt variant="caption" color="muted" style={{ marginTop: Spacing.sm }}>
              Version {Application.nativeApplicationVersion ?? '1.0.0'}
            </Txt>
          </SettingRow>
        </View>
        <Pressable
          onPress={() => {
            tap();
            confirm('Log out?', 'Your data stays on this device and comes back when you sign in again.', () =>
              update((s) => ({ ...s, profile: { ...s.profile, onboarded: false } })),
            );
          }}
          style={({ pressed }) => [styles.logout, { borderColor: p.accent }, pressed && { opacity: 0.7 }]}>
          <Txt variant="heading" color="accent">Log Out</Txt>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            tap();
            confirm(
              'Delete your account?',
              'This permanently deletes your account, profile, workouts and health data from this phone. If you have a subscription, cancel it in your Apple ID settings. This cannot be undone.',
              () => reset(),
            );
          }}
          style={({ pressed }) => [styles.delete, pressed && { opacity: 0.7 }]}>
          <Txt variant="label" color="danger">Delete Account</Txt>
        </Pressable>
      </FadeIn>
    </Screen>
  );
}

function SettingRow({
  icon,
  label,
  value,
  right,
  onPress,
  expanded,
  children,
}: {
  icon: IconName;
  label: string;
  value?: string;
  right?: ReactNode;
  onPress?: () => void;
  expanded?: boolean;
  children?: ReactNode;
}) {
  const p = usePalette();
  return (
    <Card style={{ paddingVertical: 0, paddingHorizontal: 0 }}>
      <Pressable
        disabled={!onPress}
        onPress={() => {
          tap();
          onPress?.();
        }}
        style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
        <Ionicons name={icon} size={20} color={p.text} />
        <Txt variant="label" style={{ flex: 1 }}>{label}</Txt>
        {value ? <Txt variant="caption" color="secondary">{value}</Txt> : null}
        {right ?? (onPress ? <Ionicons name={expanded ? 'chevron-down' : 'chevron-forward'} size={16} color={p.textMuted} /> : null)}
      </Pressable>
      {expanded && children ? <View style={styles.expanded}>{children}</View> : null}
    </Card>
  );
}

function Faq({ q, a }: { q: string; a: string }) {
  return (
    <View style={{ marginBottom: Spacing.md }}>
      <Txt variant="label">{q}</Txt>
      <Txt variant="caption" color="secondary">{a}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingHorizontal: Spacing.lg, minHeight: 54 },
  expanded: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.lg },
  delete: { marginTop: Spacing.lg, marginBottom: Spacing.xl, alignItems: 'center', paddingVertical: Spacing.sm },
  logout: { marginTop: Spacing.xxl, height: 50, borderRadius: Radius.pill, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
});
