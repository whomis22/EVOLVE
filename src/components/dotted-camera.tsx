import { Canvas, Fill, ImageShader, Shader, Skia, type SkImage } from '@shopify/react-native-skia';
import { CameraView, type CameraType } from 'expo-camera';
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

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
  /** Freeze the current dotted frame. Returns false if no frame is available yet. */
  freeze: () => boolean;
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
 * Live camera shown only as dots. The real camera preview sits underneath and is
 * fully covered; frames are grabbed at low resolution, never saved, and drawn
 * through the halftone shader.
 */
export const DottedCamera = forwardRef<DottedCameraHandle, Props>(function DottedCamera(
  { width, height, color, facing, cell = 7, onError, onFirstFrame },
  ref,
) {
  const camera = useRef<CameraView>(null);
  const [frame, setFrame] = useState<SkImage | null>(null);
  const [ready, setReady] = useState(false);
  const frozen = useRef(false);
  const gotFirst = useRef(false);
  const running = useRef(true);

  useImperativeHandle(ref, () => ({
    freeze: () => {
      if (!frame) return false;
      frozen.current = true;
      return true;
    },
    resume: () => {
      frozen.current = false;
    },
  }));

  const grab = useCallback(async () => {
    while (running.current) {
      if (!camera.current || frozen.current) {
        await new Promise((r) => setTimeout(r, 120));
        continue;
      }
      try {
        const pic = await camera.current.takePictureAsync({
          quality: 0.15,
          base64: true,
          skipProcessing: true,
          shutterSound: false,
          fastMode: true,
          scale: 0.2,
        } as Parameters<CameraView['takePictureAsync']>[0]);
        if (!running.current || frozen.current) continue;
        // Never keep the photo: only the decoded low-res frame is drawn.
        const b64 = pic?.base64?.replace(/^data:image\/\w+;base64,/, '');
        if (b64) {
          const img = Skia.Image.MakeImageFromEncoded(Skia.Data.fromBase64(b64));
          if (img) {
            setFrame((prev) => {
              // Free the previous frame's GPU memory right away.
              if (prev && prev !== img) setTimeout(() => prev.dispose(), 0);
              return img;
            });
            if (!gotFirst.current) {
              gotFirst.current = true;
              onFirstFrame?.();
            }
          }
        }
        // Cap at ~6 frames a second to keep memory and heat down.
        await new Promise((r) => setTimeout(r, 120));
      } catch (e) {
        onError?.(e instanceof Error ? e.message : String(e));
        await new Promise((r) => setTimeout(r, 600));
      }
    }
  }, [onError, onFirstFrame]);

  useEffect(() => {
    running.current = true;
    if (ready) grab();
    return () => {
      running.current = false;
    };
  }, [ready, grab]);

  const mirror = facing === 'front';

  return (
    <View style={{ width, height, overflow: 'hidden', backgroundColor: '#000' }}>
      <CameraView
        ref={camera}
        style={StyleSheet.absoluteFill}
        facing={facing}
        animateShutter={false}
        onCameraReady={() => setReady(true)}
        onMountError={(e) => onError?.(e.message)}
      />
      <Canvas style={[StyleSheet.absoluteFill, mirror && { transform: [{ scaleX: -1 }] }]}>
        <Fill color="#000" />
        {frame && (
          <Fill>
            <Shader source={getHalftone()} uniforms={{ cell, tint: hexToRgb(color), gain: 1.5 }}>
              <ImageShader image={frame} fit="cover" rect={{ x: 0, y: 0, width, height }} />
            </Shader>
          </Fill>
        )}
      </Canvas>
    </View>
  );
});
