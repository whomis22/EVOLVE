import {
  BlurMask,
  Canvas,
  Group,
  Oval,
  Points,
  RadialGradient,
  Rect,
  vec,
} from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useFrameCallback, useSharedValue, withSpring } from 'react-native-reanimated';

import { BODY_HEIGHT, generateBodyPoints, MUSCLE_TAG, STRIDE, type MuscleTag, type Pose } from '@/lib/body-model';
import type { BodyShape, Gender } from '@/store/types';

type Props = {
  gender: Gender;
  shape: BodyShape;
  color: string;
  width: number;
  height: number;
  /** Number of particles. Larger figures look better with more. */
  density?: number;
  pose?: Pose;
  /** Let the user drag to spin the figure. */
  interactive?: boolean;
  /** Show the glowing floor under the feet. */
  floor?: boolean;
  /** Extra floating particles around the figure. */
  aura?: number;
  /** Idle sway amplitude in radians. */
  sway?: number;
  /** Light up one muscle group; the rest of the body dims. */
  highlight?: MuscleTag;
  /** Which side faces the viewer. */
  view?: 'front' | 'back';
  /** Vertical slice of the body to fit in the frame, in metres from the floor. */
  yRange?: [number, number];
  /** Colour of the non-highlighted dots when a muscle is lit. */
  restColor?: string;
  /** Turn off the clock for static thumbnails (saves battery in grids). */
  animated?: boolean;
  style?: ViewStyle;
};

type P = { x: number; y: number };

export function DottedBody({
  gender,
  shape,
  color,
  width,
  height,
  density = 1600,
  pose = 'stand',
  interactive = true,
  floor = true,
  aura = 0,
  sway = 0.35,
  highlight,
  view = 'front',
  yRange,
  animated = true,
  restColor,
  style,
}: Props) {
  const base = useMemo(
    () => generateBodyPoints(gender, shape, density, pose),
    [gender, shape, density, pose],
  );
  const auraPts = useMemo(() => {
    const out: number[] = [];
    let s = 13;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < aura; i++) out.push(r(), r(), r() * Math.PI * 2, 0.3 + r() * 0.7);
    return out;
  }, [aura]);

  // ~30 fps clock: smooth enough for a slow sway and half the work of 60 fps.
  const clock = useSharedValue(0);
  useFrameCallback((f) => {
    'worklet';
    if (f.timeSinceFirstFrame - clock.value >= 33) clock.value = f.timeSinceFirstFrame;
  }, animated);
  const hotTag = highlight ? MUSCLE_TAG[highlight] : -1;
  const baseAngle = view === 'back' ? Math.PI : 0;
  const drag = useSharedValue(0);
  const dragStart = useSharedValue(0);

  const pan = usePanGesture({
    enabled: interactive,
    activeOffsetX: [-6, 6],
    failOffsetY: [-14, 14],
    onActivate: () => {
      'worklet';
      dragStart.value = drag.value;
    },
    onUpdate: (e) => {
      'worklet';
      drag.value = dragStart.value + e.translationX / 60;
    },
    onDeactivate: () => {
      'worklet';
      // Ease back to facing forward.
      drag.value = withSpring(0, { damping: 18, stiffness: 60 });
    },
  });

  const [y0, y1] = yRange ?? [0, pose === 'flex' ? 1.86 : BODY_HEIGHT];
  const showFloor = floor && y0 <= 0;
  const padTop = height * 0.04;
  const padBottom = height * (showFloor ? 0.07 : 0.03);
  const scale = (height - padTop - padBottom) / (y1 - y0);
  const cx = width / 2;
  const groundY = height - padBottom + y0 * scale;

  const projected = useDerivedValue(() => {
    const t = clock.value / 1000;
    const angle = baseAngle + drag.value + Math.sin(t * 0.45) * sway;
    const ca = Math.cos(angle);
    const sa = Math.sin(angle);
    const breathe = 1 + Math.sin(t * 1.6) * 0.008;
    const front: P[] = [];
    const back: P[] = [];
    const sparkle: P[] = [];
    const hot: P[] = [];
    for (let i = 0; i < base.length; i += STRIDE) {
      const x = base[i] * breathe;
      const y = base[i + 1];
      const z = base[i + 2];
      const ph = base[i + 3];
      const rx = x * ca + z * sa;
      const rz = -x * sa + z * ca;
      const persp = 3.2 / (3.2 - rz);
      const p = { x: cx + rx * scale * persp, y: groundY - y * scale };
      if (base[i + 4] === hotTag && rz >= -0.03) hot.push(p);
      else if (rz >= -0.005) front.push(p);
      else back.push(p);
      if (Math.sin(t * 2.2 + ph * 7) > 0.985) sparkle.push(p);
    }
    return { front, back, sparkle, hot };
  });

  const front = useDerivedValue(() => projected.value.front);
  const back = useDerivedValue(() => projected.value.back);
  const sparkle = useDerivedValue(() => projected.value.sparkle);
  const hot = useDerivedValue(() => projected.value.hot);
  const dimmed = hotTag >= 0;

  const auraProjected = useDerivedValue(() => {
    const t = clock.value / 1000;
    const out: P[] = [];
    for (let i = 0; i < auraPts.length; i += 4) {
      const drift = (auraPts[i + 1] - t * 0.04 * auraPts[i + 3]) % 1;
      const yy = drift < 0 ? drift + 1 : drift;
      out.push({
        x: auraPts[i] * width + Math.sin(t + auraPts[i + 2]) * 6,
        y: yy * height,
      });
    }
    return out;
  });

  const dotSize = Math.max(1.1, Math.min(2.2, width / 140));

  const canvas = (
    <Canvas style={{ width, height }}>
      {/* Soft halo behind the figure */}
      <Rect x={0} y={0} width={width} height={height}>
        <RadialGradient
          c={vec(cx, height * 0.45)}
          r={Math.min(width, height) * 0.5}
          colors={[`${color}38`, `${color}10`, '#00000000']}
        />
      </Rect>
      {showFloor && (
        <Group>
          <Oval
            x={cx - width * 0.32}
            y={groundY - height * 0.018}
            width={width * 0.64}
            height={height * 0.036}
            color={`${color}AA`}>
            <BlurMask blur={10} style="normal" />
          </Oval>
          <Oval
            x={cx - width * 0.16}
            y={groundY - height * 0.008}
            width={width * 0.32}
            height={height * 0.016}
            color="#FFFFFFAA">
            <BlurMask blur={4} style="normal" />
          </Oval>
        </Group>
      )}
      {aura > 0 && (
        <Points points={auraProjected} mode="points" color={`${color}99`} strokeWidth={dotSize * 0.9} strokeCap="round" />
      )}
      {/* Back of the body, dimmer */}
      <Points points={back} mode="points" color={dimmed && restColor ? restColor : `${color}A6`} strokeWidth={dotSize * 0.9} strokeCap="round" />
      {/* Glow pass */}
      {!dimmed && (
        <Points points={front} mode="points" color={`${color}30`} strokeWidth={dotSize * 3.4} strokeCap="round" />
      )}
      {/* Crisp front particles */}
      <Points points={front} mode="points" color={dimmed ? (restColor ?? '#FFFFFF8C') : color} strokeWidth={dotSize} strokeCap="round" />
      {/* Highlighted muscle */}
      {dimmed && (
        <Group>
          <Points points={hot} mode="points" color={`${color}55`} strokeWidth={dotSize * 3} strokeCap="round" />
          <Points points={hot} mode="points" color={color} strokeWidth={dotSize * 1.4} strokeCap="round" />
        </Group>
      )}
      {/* Twinkling highlights */}
      {animated && (
        <Points points={sparkle} mode="points" color="#FFFFFF" strokeWidth={dotSize * 1.6} strokeCap="round" />
      )}
    </Canvas>
  );

  return (
    <GestureDetector gesture={pan}>
      <View style={[styles.wrap, { width, height }, style]}>{canvas}</View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden' },
});
