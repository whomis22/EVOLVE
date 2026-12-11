import { forwardRef, useEffect, useImperativeHandle } from 'react';

import { judgePose, MP_BASE, POSE_SCRIPT, withFigure, type BodyCheck, type PosePoint } from '@/lib/pose';

export type PoseDetectorHandle = { check: (dataUrl: string, tint: string) => Promise<BodyCheck> };

type W = typeof globalThis & { __detectPose?: (src: string, tint: string) => Promise<{ points: PosePoint[] | null; figure: string | null }>; __poseWarm?: () => Promise<boolean>; __MP_BASE?: string };

function install() {
  const w = globalThis as W;
  if (!w.__detectPose) new Function(POSE_SCRIPT(w.__MP_BASE ?? MP_BASE))();
  return w;
}

/** Web build: run the same on-device model directly in the page. */
export const PoseDetector = forwardRef<PoseDetectorHandle>(function PoseDetector(_, ref) {
  useEffect(() => {
    install().__poseWarm?.().catch(() => {});
  }, []);
  useImperativeHandle(ref, () => ({
    check: async (dataUrl, tint) => {
      try {
        const r = await install().__detectPose!(dataUrl, tint);
        return withFigure(judgePose(r.points), r.figure);
      } catch (e) {
        return { status: 'error', message: e instanceof Error ? e.message : String(e) };
      }
    },
  }));
  return null;
});
