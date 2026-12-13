import { Canvas, Fill, Shader, Skia, useClock } from '@shopify/react-native-skia';
import { useMemo, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent, type ViewStyle } from 'react-native';
import { useDerivedValue, useReducedMotion } from 'react-native-reanimated';

import { usePalette } from '@/hooks/use-palette';

/**
 * Soft round halftone dots on a grid. Each dot's size follows a slow "breathing"
 * pattern: ripples flow out from the centre and six soft petals turn gently, so
 * the emblem looks like it is moving with you. Dots fade to nothing at the edge.
 */
const PULSE_SKSL = `
uniform float2 size;
uniform float cell;
uniform float time;
uniform float3 tint;

float field(float2 c) {
  float2 u = (c - size * 0.5) / (min(size.x, size.y) * 0.5);
  float r = length(u);
  float a = atan(u.y, u.x);
  // Ripples flowing outward, like a breath or a rep.
  float ripple = 0.5 + 0.5 * cos(r * 11.0 - time * 1.6);
  // Six soft petals that slowly turn.
  float petals = 0.55 + 0.45 * cos(a * 6.0 + time * 0.35 - r * 2.2);
  float f = ripple * petals;
  // Calm, empty heart in the middle and a soft round edge.
  f *= smoothstep(0.12, 0.34, r) * (1.0 - smoothstep(0.78, 1.0, r));
  return clamp(f * 1.25, 0.0, 1.0);
}

half4 main(float2 xy) {
  float2 center = (floor(xy / cell) + 0.5) * cell;
  float f = field(center);
  float rad = cell * 0.46 * sqrt(f);
  float d = distance(xy, center);
  float dotA = smoothstep(rad + 0.8, rad - 0.8, d) * step(0.04, f);
  float3 col = mix(tint, float3(1.0), f * f * 0.25);
  float alpha = dotA * (0.4 + 0.6 * f);
  return half4(half3(col * alpha), half(alpha));
}
`;

let effect: ReturnType<typeof Skia.RuntimeEffect.Make> = null;
/** Compiled lazily: on web, CanvasKit only exists after it has loaded. */
function getEffect() {
  if (!effect) effect = Skia.RuntimeEffect.Make(PULSE_SKSL);
  return effect!;
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', '').slice(0, 6), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/** Animated dotted emblem in the account's colour (pink for women, blue for men). */
export function DottedPulse({ height = 220, style }: { height?: number; style?: ViewStyle }) {
  const p = usePalette();
  const reduce = useReducedMotion();
  const clock = useClock();
  const [width, setWidth] = useState(0);
  const tint = useMemo(() => hexToRgb(p.accent), [p.accent]);
  const cell = Math.max(7, Math.round(Math.min(width || height, height) / 28));

  const uniforms = useDerivedValue(
    () => ({ size: [width, height], cell, time: reduce ? 2.0 : clock.value / 1000, tint }),
    [width, height, cell, reduce, tint],
  );

  const onLayout = (e: LayoutChangeEvent) => setWidth(Math.round(e.nativeEvent.layout.width));

  return (
    <View
      onLayout={onLayout}
      style={[styles.wrap, { height }, style]}
      accessible
      accessibilityRole="image"
      accessibilityLabel="Moving dotted pattern">
      {width > 0 && (
        <Canvas style={StyleSheet.absoluteFill}>
          <Fill>
            <Shader source={getEffect()} uniforms={uniforms} />
          </Fill>
        </Canvas>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', overflow: 'hidden' },
});
