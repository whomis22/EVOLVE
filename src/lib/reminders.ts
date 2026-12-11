import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { APP_NAME } from '@/components/brand';
import { useStore } from '@/store/store';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/** Ask for permission to show local reminders. Returns true when allowed. */
export async function requestReminderPermission() {
  if (Platform.OS === 'web') return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

/**
 * Keeps the phone's scheduled workout reminders in step with the settings:
 * one weekly local notification per training day at the chosen hour. Nothing
 * leaves the device.
 */
export function useReminderSync() {
  const { state, status } = useStore();
  const { notifications, workoutReminders, reminderHour } = state.settings;
  const days = state.profile.trainingDays.join(',');

  useEffect(() => {
    if (status !== 'ready' || Platform.OS === 'web') return;
    (async () => {
      try {
        await Notifications.cancelAllScheduledNotificationsAsync();
        if (!notifications || !workoutReminders || !days) return;
        const perm = await Notifications.getPermissionsAsync();
        if (!perm.granted) return;
        for (const d of days.split(',').map(Number)) {
          // App weekdays are Monday = 0; the scheduler wants Sunday = 1.
          const weekday = ((d + 1) % 7) + 1;
          await Notifications.scheduleNotificationAsync({
            content: { title: APP_NAME, body: "It's training day. Your workout is ready." },
            trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday, hour: reminderHour, minute: 0 },
          });
        }
      } catch {
        // Reminders are a convenience; never block the app on them.
      }
    })();
  }, [status, notifications, workoutReminders, reminderHour, days]);
}

/**
 * After a free trial starts: remind the person two days before it ends so they
 * are never charged by surprise. Call this only once the trial purchase succeeds.
 */
export async function scheduleTrialReminder(trialEnds: Date) {
  if (Platform.OS === 'web' || !(await requestReminderPermission())) return;
  const when = new Date(trialEnds.getTime() - 2 * 24 * 60 * 60 * 1000);
  if (when.getTime() <= Date.now()) return;
  await Notifications.scheduleNotificationAsync({
    content: {
      title: `Your ${APP_NAME} free trial ends in 2 days`,
      body: 'Keep going, or cancel any time in your Apple ID settings before it ends.',
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when },
  });
}
