import { DarkTheme, router, Stack, ThemeProvider, useGlobalSearchParams, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ChromeSplash } from '@/components/chrome-splash';
import { ErrorState, LoadingState } from '@/components/ui';
import { usePalette } from '@/hooks/use-palette';
import { useReminderSync } from '@/lib/reminders';
import { StoreProvider, useStore } from '@/store/store';

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootNavigator() {
  const { status } = useStore();
  const p = usePalette();
  // The chrome wordmark plays once per cold launch, over the app while it loads.
  const [showSplash, setShowSplash] = useState(true);
  return (
    <>
      <AppNavigator />
      {showSplash && <ChromeSplash accent={p.accent} ready={status !== 'loading'} onDone={() => setShowSplash(false)} />}
    </>
  );
}

function AppNavigator() {
  const { state, status, error, retry } = useStore();
  useReminderSync();
  const p = usePalette();
  const pathname = usePathname();
  const { next } = useGlobalSearchParams<{ next?: string }>();
  const onboarded = state.profile.onboarded;

  // Signed-out users always start at the welcome screen. The body scan is allowed
  // mid-setup because setup opens it with a "next" step.
  useEffect(() => {
    if (status !== 'ready' || onboarded) return;
    const inSetup = pathname.startsWith('/onboarding') || (pathname === '/scan' && !!next);
    if (!inSetup) router.replace('/onboarding');
  }, [status, onboarded, pathname, next]);

  useEffect(() => {
    if (status !== 'loading') SplashScreen.hideAsync().catch(() => {});
  }, [status]);

  if (status === 'loading') return <LoadingState />;
  if (status === 'error') return <ErrorState message={error ?? 'Could not load your data.'} onRetry={retry} />;

  const theme = {
    ...DarkTheme,
    colors: { ...DarkTheme.colors, background: p.background, card: p.background, primary: p.accent, text: p.text, border: p.border },
  };
  return (
    <ThemeProvider value={theme}>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right', contentStyle: { backgroundColor: p.background } }}>
        <Stack.Protected guard={onboarded}>
          <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
          <Stack.Screen name="settings" />
          <Stack.Screen name="analytics" />
          <Stack.Screen name="workout/[day]" options={{ gestureEnabled: false }} />
          <Stack.Screen name="complete" options={{ animation: 'fade', gestureEnabled: false }} />
          <Stack.Screen name="exercise/[id]" />
          <Stack.Screen name="program/[id]" />
          <Stack.Screen name="plan/[day]" />
          <Stack.Screen name="subscription" options={{ presentation: 'modal' }} />
          <Stack.Screen name="theme" />
          <Stack.Screen name="edit-profile" />
          <Stack.Screen name="goals" />
          <Stack.Screen name="log" options={{ presentation: 'modal' }} />
        </Stack.Protected>
        <Stack.Protected guard={!onboarded}>
          <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
        </Stack.Protected>
        {/* Body scan is used in setup and again later from Home. */}
        <Stack.Screen name="scan" options={{ animation: 'fade' }} />
      </Stack>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: '#000' }}>
      <SafeAreaProvider>
        <StoreProvider>
          <RootNavigator />
        </StoreProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
