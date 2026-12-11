import type React from 'react';
import { forwardRef, useImperativeHandle, useRef } from 'react';
import { View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import { judgePose, POSE_SCRIPT, withFigure, type BodyCheck, type PosePoint } from '@/lib/pose';

export type PoseDetectorHandle = { check: (dataUrl: string, tint: string) => Promise<BodyCheck> };

// The package's class typings clash with React 19's JSX types; the runtime component is fine.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const WV = WebView as unknown as React.ComponentType<any>;

const HTML = `<!doctype html><html><head><meta name="viewport" content="width=device-width"></head><body>
<script>${POSE_SCRIPT()}</script>
<script>
  window.__poseWarm().then(function(){ window.ReactNativeWebView.postMessage(JSON.stringify({ id: 'warm', ok: true })); })
    .catch(function(e){ window.ReactNativeWebView.postMessage(JSON.stringify({ id: 'warm', error: String(e && e.message || e) })); });
  window.__run = function(id, src, tint) {
    window.__detectPose(src, tint)
      .then(function(r){ window.ReactNativeWebView.postMessage(JSON.stringify({ id: id, points: r.points, figure: r.figure })); })
      .catch(function(e){ window.ReactNativeWebView.postMessage(JSON.stringify({ id: id, error: String(e && e.message || e) })); });
  };
</script></body></html>`;

/**
 * Invisible helper that finds a person in a photo, on the phone, with no upload.
 * Mount it on the scan screen so the model is loading while the person frames up.
 */
export const PoseDetector = forwardRef<PoseDetectorHandle>(function PoseDetector(_, ref) {
  const web = useRef<WebView>(null);
  const pending = useRef(new Map<string, (r: BodyCheck) => void>());

  useImperativeHandle(ref, () => ({
    check: (dataUrl, tint) =>
      new Promise<BodyCheck>((resolve) => {
        const id = `${Date.now()}-${Math.random()}`;
        const timer = setTimeout(() => {
          pending.current.delete(id);
          resolve({ status: 'error', message: 'Body check took too long. Check your internet connection and try again.' });
        }, 30000);
        pending.current.set(id, (r) => {
          clearTimeout(timer);
          resolve(r);
        });
        web.current?.injectJavaScript(`window.__run(${JSON.stringify(id)}, ${JSON.stringify(dataUrl)}, ${JSON.stringify(tint)}); true;`);
      }),
  }));

  const onMessage = (e: WebViewMessageEvent) => {
    try {
      const msg = JSON.parse(e.nativeEvent.data) as { id: string; points?: PosePoint[] | null; figure?: string | null; error?: string };
      const done = pending.current.get(msg.id);
      if (!done) return;
      pending.current.delete(msg.id);
      done(msg.error ? { status: 'error', message: msg.error } : withFigure(judgePose(msg.points ?? null), msg.figure));
    } catch {}
  };

  return (
    <View pointerEvents="none" style={{ position: 'absolute', width: 2, height: 2, opacity: 0, left: -10, top: -10 }}>
      <WV
        ref={web}
        source={{ html: HTML, baseUrl: 'https://localhost/' }}
        originWhitelist={['*']}
        javaScriptEnabled
        onMessage={onMessage}
        style={{ width: 2, height: 2, backgroundColor: 'transparent' }}
      />
    </View>
  );
});
