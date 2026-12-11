import { useEffect } from 'react';
import { Image, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { usePalette } from '@/hooks/use-palette';
import { ATHLETIC } from '@/lib/body';
import { useStore } from '@/store/store';
import type { BodyShape } from '@/store/types';
import { DottedBody } from './dotted-body';

/**
 * The person's body. After a scan it is their own outline from the photo, drawn
 * as glowing particles; before that, the EVOLVED figure artwork.
 * "dream" narrows or widens their outline by their dream weight (an estimate).
 */
export function YourBody({ kind, width, height, shape }: { kind: 'current' | 'dream'; width: number; height: number; shape?: BodyShape }) {
  const { state } = useStore();
  const p = usePalette();
  const { profile } = state;
  const pulse = useSharedValue(0);
  useEffect(() => {
    pulse.value = withRepeat(withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [pulse]);
  const glow = useAnimatedStyle(() => ({ opacity: 0.88 + pulse.value * 0.12 }));

  if (!profile.scanFigure) {
    const fallback = shape ?? (kind === 'dream' ? profile.dreamShape : profile.currentShape) ?? ATHLETIC;
    return <DottedBody gender={profile.gender} shape={fallback} color={p.accent} width={width} height={height} density={3400} />;
  }

  // Width follows weight roughly with the square root (height stays the same).
  let sx = 1;
  if (kind === 'dream' && profile.currentWeightKg && profile.dreamWeightKg) {
    sx = Math.min(1.15, Math.max(0.8, Math.sqrt(profile.dreamWeightKg / profile.currentWeightKg)));
  }
  return (
    <View style={{ width, height, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={[{ width, height, transform: [{ scaleX: sx }] }, glow]}>
        <Image source={{ uri: profile.scanFigure }} style={{ width, height }} resizeMode="contain" />
      </Animated.View>
    </View>
  );
}
