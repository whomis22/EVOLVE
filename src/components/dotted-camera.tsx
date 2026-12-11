import { Canvas, Fill, ImageShader, Shader, Skia, type SkImage } from '@shopify/react-native-skia';
import { CameraView, type CameraType } from 'expo-camera';
import { File } from 'expo-file-system';
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

/**
 * Halftone shader: the camera frame is split into a grid, and each cell becomes a
 * glowing dot whose size follows the brightness underneath. Bright areas (you, lit
 * by the room) become big dots; dark background becomes tiny ones.
 */
const HALFTONE_SKSL = `
uniform shader image;
uniform float cell;
uniform float3 tint;
uniform float gain;

half4 main(float2 xy) {
  float2 center = (floor(xy / cell) + 0.5) * cell;
  half4 c = image.eval(center);
  float lum = dot(float3(c.rgb), float3(0.299, 0.587, 0.114));
  lum = clamp((lum - 0.06) * gain, 0.0, 1.0);
  float r = cell * 0.48 * sqrt(lum);
  float d = distance(xy, center);
  float dotA = smoothstep(r + 0.8, r - 0.8, d);
  float glow = smoothstep(r + cell * 0.7, r, d) * 0.28 * lum;
  float3 col = mix(tint, float3(1.0), lum * lum * 0.55);
  float a = clamp(dotA + glow, 0.0, 1.0);
  return half4(half3(col * a), 1.0);
}
`;

/**
 * Live dot screen laid over the real camera preview: black everywhere except
 * round holes on a grid, with a coloured tint. The camera itself shows through
 * the holes, so the dotted view runs at the camera's full speed.
 */
const DOT_SCREEN_SKSL = `
uniform float cell;
uniform float3 tint;

half4 main(float2 xy) {
  float2 center = (floor(xy / cell) + 0.5) * cell;
  float d = distance(xy, center);
  float r = cell * 0.36;
  float hole = smoothstep(r + 0.7, r - 0.7, d);
  // Outside the holes: solid black. Inside: a light colour wash.
  half a = half(mix(1.0, 0.28, hole));
  half3 c = half3(mix(float3(0.0), tint, hole)) * a;
  return half4(c, a);
}
`;

let dotScreen: ReturnType<typeof Skia.RuntimeEffect.Make> = null;
function getDotScreen() {
  if (!dotScreen) dotScreen = Skia.RuntimeEffect.Make(DOT_SCREEN_SKSL);
  return dotScreen!;
}

let halftone: ReturnType<typeof Skia.RuntimeEffect.Make> = null;
/** Compiled lazily: on web, CanvasKit only exists after it has loaded. */
function getHalftone() {
  if (!halftone) halftone = Skia.RuntimeEffect.Make(HALFTONE_SKSL);
  return halftone!;
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', '').slice(0, 6), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export type DottedCameraHandle = {
  /**
   * Take one photo and freeze it as a dotted frame. Resolves with the photo as a
   * data URL (kept in memory only, for the body check), or null if it failed.
   */
  freeze: () => Promise<string | null>;
  resume: () => void;
};

type Props = {
  width: number;
  height: number;
  color: string;
  facing: CameraType;
  /** Dot grid size in points. */
  cell?: number;
  onError?: (message: string) => void;
  onFirstFrame?: () => void;
};

/**
 * Live camera shown as dots. The real camera preview runs at full speed under a
 * GPU dot screen; the captured photo is redrawn through the halftone shader.
 */
export const DottedCamera = forwardRef<DottedCameraHandle, Props>(function DottedCamera(
  { width, height, color, facing, cell = 7, onError, onFirstFrame },
  ref,
) {
  const camera = useRef<CameraView>(null);
  const [frame, setFrame] = useState<SkImage | null>(null);
  const onErrorRef = useRef(onError);
  const onFirstFrameRef = useRef(onFirstFrame);
  onErrorRef.current = onError;
  onFirstFrameRef.current = onFirstFrame;

  useImperativeHandle(ref, () => ({
    freeze: async () => {
      try {
        // One full photo at capture time. It is decoded in memory and never saved.
        const pic = await camera.current?.takePictureAsync({ quality: 0.5, base64: true, shutterSound: false, scale: 0.5 } as Parameters<CameraView['takePictureAsync']>[0]);
        // The camera writes a temp file too: delete it now so nothing stays on the phone.
        if (pic?.uri && Platform.OS !== 'web') {
          try {
            new File(pic.uri).delete();
          } catch {}
        }
        const b64 = pic?.base64?.replace(/^data:image\/\w+;base64,/, '');
        const img = b64 ? Skia.Image.MakeImageFromEncoded(Skia.Data.fromBase64(b64)) : null;
        if (!img || !b64) return null;
        setFrame((prev) => {
          if (prev && prev !== img) setTimeout(() => prev.dispose(), 400);
          return img;
        });
        return `data:image/jpeg;base64,${b64}`;
      } catch (e) {
        onErrorRef.current?.(e instanceof Error ? e.message : String(e));
        return null;
      }
    },
    resume: () => {
      setFrame((prev) => {
        if (prev) setTimeout(() => prev.dispose(), 400);
        return null;
      });
    },
  }));

  useEffect(() => () => frame?.dispose(), []); // eslint-disable-line react-hooks/exhaustive-deps

  const mirror = facing === 'front';

  return (
    <View style={{ width, height, overflow: 'hidden', backgroundColor: '#000' }}>
      <CameraView
        ref={camera}
        style={StyleSheet.absoluteFill}
        facing={facing}
        animateShutter={false}
        onCameraReady={() => onFirstFrameRef.current?.()}
        onMountError={(e) => onErrorRef.current?.(e.message)}
      />
      {frame ? (
        <Canvas style={StyleSheet.flatten([StyleSheet.absoluteFill, mirror ? { transform: [{ scaleX: -1 }] } : null])}>
          <Fill color="#000" />
          <Fill>
            <Shader source={getHalftone()} uniforms={{ cell, tint: hexToRgb(color), gain: 1.5 }}>
              <ImageShader image={frame} fit="cover" rect={{ x: 0, y: 0, width, height }} />
            </Shader>
          </Fill>
        </Canvas>
      ) : (
        <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
          <Fill>
            <Shader source={getDotScreen()} uniforms={{ cell, tint: hexToRgb(color) }} />
          </Fill>
        </Canvas>
      )}
    </View>
  );
});
