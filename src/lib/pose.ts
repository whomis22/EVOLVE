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
  | { status: 'ok'; box: { x: number; y: number; w: number; h: number }; points: PosePoint[]; figure?: string | null }
  | { status: 'no-person' }
  | { status: 'partial'; missing: 'head' | 'feet' | 'both' }
  | { status: 'far' }
  | { status: 'error'; message: string };

/** Attach the particle figure to a passing check. */
export const withFigure = (c: BodyCheck, figure?: string | null): BodyCheck => (c.status === 'ok' ? { ...c, figure: figure ?? null } : c);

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
 * Script that defines window.__detectPose(dataUrl, tint) =>
 *   Promise<{ points: PosePoint[] | null; figure: string | null }>.
 * `figure` is a PNG (data URL) of the person's own silhouette from the photo,
 * redrawn as glowing square particles on a transparent background. The photo
 * itself is never kept. Shared by the WebView (phone) and the web build.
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
      runningMode: 'IMAGE', numPoses: 1, outputSegmentationMasks: true,
    });
    return lm;
  }

  function hexRgb(h) {
    const n = parseInt(String(h || '#ff4fb4').replace('#', '').slice(0, 6), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  // Draw the silhouette as a glowing particle figure, cropped to the body.
  function makeFigure(mask, mw, mh, tint, img) {
    // Photo brightness, only used to vary particle density (shape and light).
    const pc = document.createElement('canvas'); pc.width = mw; pc.height = mh;
    const pg = pc.getContext('2d'); pg.drawImage(img, 0, 0, mw, mh);
    const px = pg.getImageData(0, 0, mw, mh).data;
    const lum = function(x, y) { const i = (y * mw + x) * 4; return (px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11) / 255; };
    // Body box from the mask.
    let x0 = mw, y0 = mh, x1 = 0, y1 = 0;
    for (let y = 0; y < mh; y += 2) for (let x = 0; x < mw; x += 2) {
      if (mask[y * mw + x] > 0.5) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    if (x1 <= x0 || y1 <= y0) return null;
    const bh = y1 - y0, bw = x1 - x0;
    // Output keeps the body's true proportions: fixed height, width follows.
    const OH = 1200, k = OH / (bh * 1.08);
    const OW = Math.round(Math.max(bw * 1.08 + bh * 0.16, bh * 0.45) * k);
    const ox = (OW - bw * k) / 2, oy = (OH - bh * k) / 2;
    const toM = function(qx, qy) { return [Math.round(x0 + (qx - ox) / k), Math.round(y0 + (qy - oy) / k)]; };
    const sample = function(qx, qy) {
      const t = toM(qx, qy), mx = t[0], my = t[1];
      if (mx < 0 || my < 0 || mx >= mw || my >= mh) return 0;
      return mask[my * mw + mx];
    };
    const light = function(qx, qy) {
      const t = toM(qx, qy);
      return lum(Math.max(0, Math.min(mw - 1, t[0])), Math.max(0, Math.min(mh - 1, t[1])));
    };
    const c = hexRgb(tint);
    const out = document.createElement('canvas'); out.width = OW; out.height = OH;
    const g = out.getContext('2d');

    // Soft body fill + outer glow (blur by drawing small and scaling up).
    const SM = 10, sw = Math.ceil(OW / SM), sh = Math.ceil(OH / SM);
    const small = document.createElement('canvas'); small.width = sw; small.height = sh;
    const sg = small.getContext('2d'); const sd = sg.createImageData(sw, sh);
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
      const a = sample(x * SM + SM / 2, y * SM + SM / 2);
      const i = (y * sw + x) * 4; sd.data[i] = c[0]; sd.data[i + 1] = c[1]; sd.data[i + 2] = c[2]; sd.data[i + 3] = a * 255;
    }
    sg.putImageData(sd, 0, 0);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.globalAlpha = 0.45; g.drawImage(small, -SM * 4, -SM * 4, OW + SM * 8, OH + SM * 8);
    g.globalAlpha = 0.55; g.drawImage(small, 0, 0, OW, OH);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'lighter';

    // Square particles inside the body, brighter towards the edges (rim light).
    const cell = 9;
    let seed = 7;
    const rnd = function() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let y = 0; y < OH; y += cell) for (let x = 0; x < OW; x += cell) {
      const m = sample(x, y);
      if (m < 0.5) continue;
      const edge = Math.min(1, (4 - (sample(x - 14, y) + sample(x + 14, y) + sample(x, y - 14) + sample(x, y + 14))) / 2);
      const l = light(x, y);
      const n = 2;
      for (let j = 0; j < n; j++) {
        if (rnd() > 0.38 + l * 0.35 + edge * 0.35) continue;
        const s = 2.5 + rnd() * 6.5;
        const qx = x + (rnd() - 0.5) * cell, qy = y + (rnd() - 0.5) * cell;
        const w = 0.7 + rnd() * 0.3;
        const r = Math.round(c[0] + (255 - c[0]) * w), gg = Math.round(c[1] + (255 - c[1]) * w), b = Math.round(c[2] + (255 - c[2]) * w);
        g.fillStyle = 'rgba(' + r + ',' + gg + ',' + b + ',' + (0.55 + rnd() * 0.45) + ')';
        g.fillRect(qx - s / 2, qy - s / 2, s, s);
      }
    }
    return out.toDataURL('image/png');
  }

  window.__poseWarm = function(){ return load().then(function(){ return true; }); };
  window.__detectPose = async function(src, tint) {
    const l = await load();
    const img = new Image();
    img.src = src;
    await img.decode();
    const r = l.detect(img);
    const p = r && r.landmarks && r.landmarks[0];
    let figure = null;
    try {
      const m = r && r.segmentationMasks && r.segmentationMasks[0];
      if (p && m) figure = makeFigure(m.getAsFloat32Array(), m.width, m.height, tint, img);
      if (r && r.segmentationMasks) r.segmentationMasks.forEach(function(x){ x.close(); });
    } catch (e) {}
    if (!p) return { points: null, figure: null };
    return { points: p.map(function(q){ return { x: q.x, y: q.y, v: q.visibility == null ? 1 : q.visibility }; }), figure: figure };
  };
})();
`;
