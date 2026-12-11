import { LinearGradient } from "expo-linear-gradient";
import { useEffect } from "react";
import { Image, StyleSheet, View, type ViewStyle } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import Svg, {
  Defs,
  Ellipse,
  RadialGradient,
  Rect,
  Stop,
} from "react-native-svg";

import type { MuscleTag, Pose } from "@/lib/body-model";
import type { BodyShape, Gender } from "@/store/types";

// The owner's own glowing figure artwork, cropped to 700 x 1416.
const FIGURES = {
  pink: require("../../assets/figures/figure-pink.jpg"),
  blue: require("../../assets/figures/figure-blue.jpg"),
};
// Same artwork cut out on a transparent background (backdrop and floor removed),
// so a spinning figure floats on its own with no box around it.
const CUTOUTS = {
  pink: require("../../assets/figures/figure-pink-cutout.png"),
  blue: require("../../assets/figures/figure-blue-cutout.png"),
};
const IMG_W = 700;
const IMG_H = 1416;

type Spot = { cx: number; cy: number; rx: number; ry: number };
const pair = (dx: number, cy: number, rx: number, ry: number): Spot[] => [
  { cx: 355 - dx, cy, rx, ry },
  { cx: 355 + dx, cy, rx, ry },
];

/** Where each muscle group sits on the artwork, in image pixels. */
const MUSCLE_SPOTS: Record<Exclude<MuscleTag, "none">, Spot[]> = {
  chest: pair(55, 345, 62, 50),
  shoulders: pair(135, 318, 42, 46),
  biceps: pair(152, 425, 34, 66),
  triceps: pair(162, 430, 30, 70),
  back: pair(72, 430, 52, 95),
  abs: [{ cx: 355, cy: 490, rx: 62, ry: 95 }],
  glutes: pair(50, 640, 58, 55),
  quads: pair(60, 800, 50, 135),
  hamstrings: pair(58, 850, 46, 125),
};

type Props = {
  gender: Gender;
  shape: BodyShape;
  color: string;
  width: number;
  height: number;
  /** Kept for API compatibility with the earlier particle renderer. */
  density?: number;
  pose?: Pose;
  interactive?: boolean;
  floor?: boolean;
  aura?: number;
  sway?: number;
  /** Light up one muscle group; the rest of the body dims. */
  highlight?: MuscleTag;
  view?: "front" | "back";
  yRange?: [number, number];
  animated?: boolean;
  restColor?: string;
  /** Turn slowly round and round, like a turntable. */
  spin?: boolean;
  style?: ViewStyle;
};

function isBlue(hex: string) {
  const n = parseInt(hex.replace("#", "").slice(0, 6), 16);
  return (n & 255) > ((n >> 16) & 255);
}

/** The glowing figure, drawn from the owner's artwork in pink or blue. */
export function DottedBody({
  color,
  width,
  height,
  highlight,
  animated = true,
  spin = false,
  style,
}: Props) {
  const source = spin
    ? isBlue(color)
      ? CUTOUTS.blue
      : CUTOUTS.pink
    : isBlue(color)
      ? FIGURES.blue
      : FIGURES.pink;
  // Cover the frame, keeping the figure centred. A floating (spinning) figure is
  // fitted whole instead, so the head and feet always show.
  const s = spin
    ? Math.min(width / IMG_W, height / IMG_H)
    : Math.max(width / IMG_W, height / IMG_H);
  const iw = IMG_W * s;
  const ih = IMG_H * s;
  const left = (width - iw) / 2;
  const top = (height - ih) / 2;
  const spots =
    highlight && highlight !== "none" ? MUSCLE_SPOTS[highlight] : null;

  // A slow glow pulse so the figure feels alive.
  const pulse = useSharedValue(0);
  useEffect(() => {
    if (!animated) return;
    pulse.value = withRepeat(
      withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
  }, [animated, pulse]);
  const turn = useSharedValue(0);
  useEffect(() => {
    if (!spin) return;
    turn.value = 0;
    turn.value = withRepeat(
      withTiming(360, { duration: 12000, easing: Easing.linear }),
      -1,
      false,
    );
  }, [spin, turn]);
  const glow = useAnimatedStyle(() => ({
    opacity: 0.88 + pulse.value * 0.12,
    transform: spin
      ? [{ perspective: 900 }, { rotateY: `${turn.value}deg` }]
      : [],
  }));

  return (
    <View
      style={[styles.wrap, { width, height }, spin && styles.floating, style]}
    >
      <Animated.View style={[StyleSheet.absoluteFill, glow]}>
        <Image
          source={source}
          style={{ position: "absolute", left, top, width: iw, height: ih }}
          resizeMode="stretch"
        />
      </Animated.View>
      {spots && (
        <Svg
          style={{ position: "absolute", left, top }}
          width={iw}
          height={ih}
          viewBox={`0 0 ${IMG_W} ${IMG_H}`}
        >
          <Defs>
            <RadialGradient id="hot" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.95} />
              <Stop offset="0.45" stopColor={color} stopOpacity={0.9} />
              <Stop offset="1" stopColor={color} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          {/* Dim the rest of the body so the muscle stands out. */}
          <Rect
            x={0}
            y={0}
            width={IMG_W}
            height={IMG_H}
            fill="#000"
            opacity={0.55}
          />
          {spots.map((sp, i) => (
            <Ellipse
              key={i}
              cx={sp.cx}
              cy={sp.cy}
              rx={sp.rx * 1.5}
              ry={sp.ry * 1.35}
              fill="url(#hot)"
            />
          ))}
        </Svg>
      )}
      {/* Blend the artwork's edges into the black app background. */}
      {!spin && (
        <>
          <LinearGradient
            colors={["#000", "#0000"]}
            style={[styles.edge, { top: 0, height: height * 0.2 }]}
          />
          <LinearGradient
            colors={["#0000", "#000"]}
            style={[styles.edge, { bottom: 0, height: height * 0.16 }]}
          />
          <LinearGradient
            colors={["#000", "#000C", "#0000"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.side, { left: 0, width: width * 0.3 }]}
          />
          <LinearGradient
            colors={["#0000", "#000C", "#000"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.side, { right: 0, width: width * 0.3 }]}
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { overflow: "hidden", backgroundColor: "#000" },
  floating: { overflow: "visible", backgroundColor: "transparent" },
  edge: { position: "absolute", left: 0, right: 0 },
  side: { position: "absolute", top: 0, bottom: 0 },
});
