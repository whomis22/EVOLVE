import Ionicons from '@expo/vector-icons/Ionicons';
import { useCameraPermissions, type CameraType } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeOut, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DottedCamera, type DottedCameraHandle } from '@/components/dotted-camera';
import { Button, IconButton, LoadingState, Txt, tap } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { useStore } from '@/store/store';

export default function ScanScreen() {
  const { next } = useLocalSearchParams<{ next?: string }>();
  const { state, update } = useStore();
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>('front');
  const [timer, setTimer] = useState(true);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [captured, setCaptured] = useState(false);
  const [live, setLive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cam = useRef<DottedCameraHandle>(null);

  const goNext = () => {
    update((s) => ({ ...s, profile: { ...s.profile, scanned: true } }));
    if (next) router.replace(next as never);
    else if (state.profile.onboarded) router.back();
    else router.replace('/onboarding/current-body');
  };
  const skip = () => {
    if (next) router.replace(next as never);
    else if (state.profile.onboarded) router.back();
    else router.replace('/onboarding/current-body');
  };

  useEffect(() => {
    if (countdown == null) return;
    if (countdown === 0) {
      if (cam.current?.freeze()) {
        setCaptured(true);
        if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
      setCountdown(null);
      return;
    }
    const t = setTimeout(() => setCountdown((c) => (c == null ? null : c - 1)), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  if (!permission) return <LoadingState label="Starting camera…" />;

  if (!permission.granted) {
    return (
      <View style={[styles.center, { backgroundColor: p.background, paddingTop: insets.top, paddingBottom: insets.bottom + Spacing.xl }]}>
        <View style={[styles.permIcon, { backgroundColor: p.accentDim }]}>
          <Ionicons name="scan" size={36} color={p.accent} />
        </View>
        <Txt variant="title" align="center" style={{ marginTop: Spacing.xl }}>See yourself in dots</Txt>
        <Txt variant="body" color="secondary" align="center" style={{ marginTop: Spacing.sm }}>
          EVOLVED uses your camera to show you as a glowing dotted figure. Photos are never saved or uploaded.
        </Txt>
        {permission.canAskAgain ? (
          <Button title="Allow camera" onPress={requestPermission} style={{ marginTop: Spacing.xxl, alignSelf: 'stretch' }} />
        ) : (
          <Button title="Open settings" onPress={() => Linking.openSettings()} style={{ marginTop: Spacing.xxl, alignSelf: 'stretch' }} />
        )}
        <Button title="Skip for now" variant="ghost" onPress={skip} style={{ marginTop: Spacing.sm, alignSelf: 'stretch' }} />
      </View>
    );
  }

  const startCapture = () => {
    tap();
    if (timer) setCountdown(5);
    else setCountdown(0);
  };

  return (
    <View style={[styles.root, { backgroundColor: '#000' }]}>
      <DottedCamera
        ref={cam}
        width={width}
        height={height}
        color={p.accent}
        facing={facing}
        onFirstFrame={() => setLive(true)}
        onError={(m) => setError(m)}
      />

      {/* Framing guide */}
      {!captured && (
        <View pointerEvents="none" style={[styles.guide, { top: insets.top + 70, bottom: insets.bottom + 150 }]}>
          {(['tl', 'tr', 'bl', 'br'] as const).map((c) => (
            <View key={c} style={[styles.corner, cornerStyle(c), { borderColor: p.accent }]} />
          ))}
        </View>
      )}

      <View style={[styles.top, { paddingTop: insets.top + Spacing.sm }]}>
        <IconButton name="close" label="Close" onPress={skip} />
        <View style={{ alignItems: 'center' }}>
          <Txt variant="heading">Body Scan</Txt>
          <Txt variant="caption" color="secondary">
            {captured ? 'Looking good' : live ? 'Stand back so your whole body fits' : 'Starting camera…'}
          </Txt>
        </View>
        <IconButton name="camera-reverse-outline" label="Flip camera" onPress={() => setFacing((f) => (f === 'front' ? 'back' : 'front'))} />
      </View>

      {countdown != null && countdown > 0 && (
        <Animated.View key={countdown} entering={ZoomIn} exiting={FadeOut} style={styles.countdown} pointerEvents="none">
          <Txt variant="display" style={{ fontSize: 96, color: p.text }}>{countdown}</Txt>
        </Animated.View>
      )}

      <View style={[styles.bottom, { paddingBottom: insets.bottom + Spacing.xl }]}>
        {error && !live ? (
          <Animated.View entering={FadeIn} style={[styles.errorBox, { backgroundColor: p.card, borderColor: p.border }]}>
            <Txt variant="label" align="center">The camera isn't available here.</Txt>
            <Txt variant="caption" color="secondary" align="center">{error}</Txt>
            <Button title="Skip for now" size="md" variant="outline" onPress={skip} style={{ marginTop: Spacing.md }} />
          </Animated.View>
        ) : captured ? (
          <Animated.View entering={FadeIn} style={{ alignSelf: 'stretch', gap: Spacing.sm }}>
            <Button title="Use this scan" trailingIcon="chevron-forward" onPress={goNext} />
            <Button
              title="Retake"
              variant="ghost"
              onPress={() => {
                cam.current?.resume();
                setCaptured(false);
              }}
            />
          </Animated.View>
        ) : (
          <View style={styles.controls}>
            <Pressable onPress={() => setTimer((t) => !t)} style={styles.side} hitSlop={8}>
              <Ionicons name="timer-outline" size={22} color={timer ? p.accent : p.textSecondary} />
              <Txt variant="caption" color={timer ? 'accent' : 'secondary'}>{timer ? '5s' : 'Off'}</Txt>
            </Pressable>
            <Pressable
              accessibilityLabel="Capture"
              disabled={!live || countdown != null}
              onPress={startCapture}
              style={[styles.shutter, { borderColor: p.accent, opacity: live ? 1 : 0.4 }]}>
              <View style={[styles.shutterInner, { backgroundColor: p.accent, shadowColor: p.accent }]} />
            </Pressable>
            <View style={styles.side} />
          </View>
        )}
      </View>
    </View>
  );
}

function cornerStyle(c: 'tl' | 'tr' | 'bl' | 'br') {
  const s = 3;
  return {
    tl: { top: 0, left: 0, borderTopWidth: s, borderLeftWidth: s, borderTopLeftRadius: 18 },
    tr: { top: 0, right: 0, borderTopWidth: s, borderRightWidth: s, borderTopRightRadius: 18 },
    bl: { bottom: 0, left: 0, borderBottomWidth: s, borderLeftWidth: s, borderBottomLeftRadius: 18 },
    br: { bottom: 0, right: 0, borderBottomWidth: s, borderRightWidth: s, borderBottomRightRadius: 18 },
  }[c];
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.xxl },
  permIcon: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center' },
  top: { position: 'absolute', left: 0, right: 0, top: 0, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.lg },
  guide: { position: 'absolute', left: '12%', right: '12%' },
  corner: { position: 'absolute', width: 36, height: 36, opacity: 0.85 },
  countdown: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', paddingHorizontal: Spacing.xl },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', alignSelf: 'stretch', paddingHorizontal: Spacing.xl },
  side: { width: 56, alignItems: 'center', gap: 2 },
  shutter: { width: 78, height: 78, borderRadius: 39, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  shutterInner: { width: 62, height: 62, borderRadius: 31, shadowOpacity: 0.9, shadowRadius: 14, shadowOffset: { width: 0, height: 0 } },
  errorBox: { alignSelf: 'stretch', borderWidth: 1, borderRadius: Radius.lg, padding: Spacing.lg },
});
