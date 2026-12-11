/**
 * Person check for the body scan. Runs Google's MediaPipe Pose Landmarker
 * entirely on the phone: the photo never leaves the device. Only the model
 * files are downloaded (once, then cached by the system).
 */
export const MP_VERSION = '1.3.0';
export const MP_BASE = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}`;
export const MP_MODEL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

export type PosePoint = { x: number; y: number; v: number };

export type BodyCheck =
  | { status: 'ok'; box: { x: number; y: number; w: number; h: number }; points: PosePoint[] }
  | { status: 'no-person' }
  | { status: 'partial'; missing: 'head' | 'feet' | 'both' }
  | { status: 'far' }
  | { status: 'error'; message: string };

/** Judge 33 MediaPipe landmarks (normalised 0..1). */
export function judgePose(points: PosePoint[] | null): BodyCheck {
  if (!points || points.length < 33) return { status: 'no-person' };
  const seen = (i: number) => points[i].v > 0.5 && points[i].x > -0.02 && points[i].x < 1.02 && points[i].y > -0.02 && points[i].y < 1.02;
  // Head: nose or either eye. Feet: either ankle or heel.
  const head = [0, 2, 5].some(seen);
  const feet = [27, 28, 29, 30].some(seen);
  // Shoulders + hips must be there too, so a face alone or a poster corner won't pass.
  const torso = [11, 12].some(seen) && [23, 24].some(seen);
  if (!torso && !head && !feet) return { status: 'no-person' };
  if (!head || !feet) return { status: 'partial', missing: !head && !feet ? 'both' : !head ? 'head' : 'feet' };
  if (!torso) return { status: 'no-person' };
  const vis = points.filter((p) => p.v > 0.5);
  const xs = vis.map((p) => p.x);
  const ys = vis.map((p) => p.y);
  const x = Math.max(0, Math.min(...xs));
  const y = Math.max(0, Math.min(...ys));
  const h = Math.min(1, Math.max(...ys)) - y;
  // A tiny figure far away gives a poor scan.
  if (h < 0.35) return { status: 'far' };
  return { status: 'ok', points, box: { x, y, w: Math.min(1, Math.max(...xs)) - x, h } };
}

/**
 * Script that defines window.__detectPose(dataUrl) => Promise<PosePoint[] | null>.
 * Shared by the WebView (phone) and the web build.
 */
export const POSE_SCRIPT = (base = MP_BASE) => `
(function(){
  let lm = null;
  async function load() {
    if (lm) return lm;
    const mod = await import('${base}/vision_bundle.mjs');
    const files = await mod.FilesetResolver.forVisionTasks('${base}/wasm');
    lm = await mod.PoseLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: '${MP_MODEL}', delegate: 'CPU' },
      runningMode: 'IMAGE', numPoses: 1,
    });
    return lm;
  }
  window.__poseWarm = function(){ return load().then(function(){ return true; }); };
  window.__detectPose = async function(src) {
    const l = await load();
    const img = new Image();
    img.src = src;
    await img.decode();
    const r = l.detect(img);
    const p = r && r.landmarks && r.landmarks[0];
    if (!p) return null;
    return p.map(function(q){ return { x: q.x, y: q.y, v: q.visibility == null ? 1 : q.visibility }; });
  };
})();
`;
