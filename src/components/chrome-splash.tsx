import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useMemo, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, G, LinearGradient, Mask, RadialGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';

import { APP_NAME } from '@/components/brand';

const AnimatedRect = Animated.createAnimatedComponent(Rect);

// The wordmark is drawn in a fixed box and scaled to the screen.
const VB_W = 640;
const VB_H = 160;
const CX = VB_W / 2;
const BASE = 112; // text baseline
const FONT = 104;
const SKEW = -13; // forward lean, the same on every platform (no reliance on an italic system font)
const BAND = 150; // width of the light sweep

const WEB_FONT = "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Inter Display', Inter, 'Segoe UI', Roboto, sans-serif";

const SWEEP_FROM = -BAND - 60;
const SWEEP_TO = VB_W + 60;

/** Thin horizontal streaks that give the letters a brushed-metal grain. Fixed seed so it never flickers. */
function useBrushLines() {
  return useMemo(() => {
    let seed = 7;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const lines: { y: number; h: number; o: number; light: boolean }[] = [];
    for (let y = 0; y < VB_H; ) {
      const h = 0.6 + rand() * 1.6;
      lines.push({ y, h, o: 0.05 + rand() * 0.16, light: rand() > 0.5 });
      y += h + rand() * 1.4;
    }
    return lines;
  }, []);
}

type Props = {
  /** Account colour. Used only as a faint tint on the edges of the light sweep and the glow behind. */
  accent: string;
  /** True once the app underneath is ready to be shown. */
  ready: boolean;
  onDone: () => void;
};

/**
 * Opening screen: the EVOLVED wordmark in brushed chrome on black, with a light sweep across it.
 * Sits on top of the app for one cold launch, then fades away once the app is ready.
 */
export function ChromeSplash({ accent, ready, onDone }: Props) {
  const reduceMotion = useReducedMotion();
  const lines = useBrushLines();

  const reveal = useSharedValue(0); // wordmark fade + settle
  const sweep = useSharedValue(SWEEP_FROM);
  const glow = useSharedValue(0);
  const out = useSharedValue(1);
  const [played, setPlayed] = useState(false);

  useEffect(() => {
    // The native splash is plain black, so swap to this the moment it is mounted.
    SplashScreen.hideAsync().catch(() => {});
    const finish = () => setPlayed(true);
    if (reduceMotion) {
      reveal.value = withTiming(1, { duration: 300 }, (f) => f && runOnJS(finish)());
      return;
    }
    reveal.value = withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) });
    sweep.value = withDelay(
      450,
      withSequence(
        withTiming(SWEEP_TO, { duration: 1100, easing: Easing.inOut(Easing.quad) }),
        withTiming(SWEEP_FROM, { duration: 0 }),
        withDelay(180, withTiming(SWEEP_TO, { duration: 900, easing: Easing.inOut(Easing.quad) }, (f) => f && runOnJS(finish)())),
      ),
    );
    glow.value = withDelay(700, withTiming(1, { duration: 1200 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!played || !ready) return;
    out.value = withTiming(0, { duration: 450, easing: Easing.in(Easing.quad) }, (f) => f && runOnJS(onDone)());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [played, ready]);

  const rootStyle = useAnimatedStyle(() => ({ opacity: out.value }));
  const markStyle = useAnimatedStyle(() => ({
    opacity: reveal.value,
    transform: [{ scale: 0.94 + reveal.value * 0.06 }],
  }));
  const glowStyle = useAnimatedStyle(() => ({ opacity: glow.value * 0.55 }));
  const sweepProps = useAnimatedProps(() => ({ x: sweep.value }));

  const skew = `translate(${CX} ${BASE - FONT / 2}) skewX(${SKEW}) translate(${-CX} ${-(BASE - FONT / 2)})`;
  const textProps = {
    x: CX,
    y: BASE,
    fontSize: FONT,
    fontWeight: '900' as const,
    letterSpacing: 3,
    textAnchor: 'middle' as const,
    // Native uses the system font (SF Pro on iPhone), like the rest of the app. Web names it explicitly.
    fontFamily: Platform.OS === 'web' ? WEB_FONT : undefined,
  };

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.root, rootStyle]} pointerEvents={played ? 'none' : 'auto'}>
      {/* Faint account-colour glow behind the letters. */}
      <Animated.View style={[StyleSheet.absoluteFill, styles.center, glowStyle]} pointerEvents="none">
        <View style={styles.glowBox}>
          <Svg width="100%" height="100%">
          <Defs>
            <RadialGradient id="glow" cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0" stopColor={accent} stopOpacity={0.35} />
              <Stop offset="0.7" stopColor={accent} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect x={0} y={0} width="100%" height="100%" fill="url(#glow)" />
          </Svg>
        </View>
      </Animated.View>

      <Animated.View style={[styles.markBox, markStyle]} accessible accessibilityRole="image" accessibilityLabel={APP_NAME}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${VB_W} ${VB_H}`}>
          <Defs>
            {/* Chrome: bright top, dark horizon line just above the middle, cooler lower half. */}
            <LinearGradient id="chrome" x1="0" y1={BASE - FONT * 0.74} x2="0" y2={BASE} gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#FDFDFF" />
              <Stop offset="0.3" stopColor="#D9DADF" />
              <Stop offset="0.5" stopColor="#8E8F96" />
              <Stop offset="0.53" stopColor="#4A4B51" />
              <Stop offset="0.62" stopColor="#B4B5BC" />
              <Stop offset="0.82" stopColor="#E6E7EC" />
              <Stop offset="1" stopColor="#7C7D84" />
            </LinearGradient>
            {/* Left to right falloff, like the reference: lit at the start, dimmer toward the end. */}
            <LinearGradient id="falloff" x1="0" y1="0" x2={VB_W} y2="0" gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#000" stopOpacity={0} />
              <Stop offset="0.55" stopColor="#000" stopOpacity={0.05} />
              <Stop offset="1" stopColor="#000" stopOpacity={0.55} />
            </LinearGradient>
            <LinearGradient id="sweep" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0} />
              <Stop offset="0.3" stopColor={accent} stopOpacity={0.12} />
              <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0.95} />
              <Stop offset="0.7" stopColor={accent} stopOpacity={0.12} />
              <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
            </LinearGradient>
            <Mask id="letters" x="0" y="0" width={VB_W} height={VB_H} maskUnits="userSpaceOnUse">
              <G transform={skew}>
                <SvgText {...textProps} fill="#FFFFFF">
                  {APP_NAME}
                </SvgText>
              </G>
            </Mask>
          </Defs>

          {/* Dark bevel just under the letters for depth. */}
          <G transform={`translate(0 3) ${skew}`}>
            <SvgText {...textProps} fill="#1B1B1F">
              {APP_NAME}
            </SvgText>
          </G>

          <G mask="url(#letters)">
            <Rect x={0} y={0} width={VB_W} height={VB_H} fill="url(#chrome)" />
            {lines.map((l, i) => (
              <Rect key={i} x={0} y={l.y} width={VB_W} height={l.h} fill={l.light ? '#FFFFFF' : '#000000'} opacity={l.o} />
            ))}
            <Rect x={0} y={0} width={VB_W} height={VB_H} fill="url(#falloff)" />
            {!reduceMotion && (
              <AnimatedRect
                animatedProps={sweepProps}
                y={0}
                width={BAND}
                height={VB_H}
                fill="url(#sweep)"
                transform="skewX(-22)"
              />
            )}
          </G>
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: '#000', alignItems: 'center', justifyContent: 'center', zIndex: 1000 },
  center: { alignItems: 'center', justifyContent: 'center' },
  // Sized by layout rather than window size, so it is right on the very first frame.
  markBox: { width: '82%', maxWidth: 440, aspectRatio: VB_W / VB_H },
  glowBox: { width: 560, height: 300 },
});
