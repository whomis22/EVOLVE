import { View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';

import { usePalette } from '@/hooks/use-palette';

export function ProgressRing({
  size = 120,
  stroke = 10,
  progress,
  children,
}: {
  size?: number;
  stroke?: number;
  progress: number;
  children?: React.ReactNode;
}) {
  const p = usePalette();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.min(1, Math.max(0, progress));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={p.border} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={p.accent}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${c} ${c}`}
          strokeDashoffset={c * (1 - v)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      {children}
    </View>
  );
}

export function LineChart({
  data,
  labels,
  width,
  height = 140,
  unit = '',
}: {
  data: number[];
  labels?: string[];
  width: number;
  height?: number;
  unit?: string;
}) {
  const p = usePalette();
  const padX = 12;
  const padTop = 14;
  const padBottom = labels ? 22 : 8;
  if (data.length === 0) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const w = width - padX * 2;
  const h = height - padTop - padBottom;
  const pts = data.map((v, i) => ({
    x: padX + (data.length === 1 ? w / 2 : (i / (data.length - 1)) * w),
    y: padTop + h - ((v - min) / span) * h * 0.85 - h * 0.075,
  }));
  const line = pts.map((pt, i) => `${i ? 'L' : 'M'}${pt.x},${pt.y}`).join(' ');
  const area = `${line} L${pts[pts.length - 1].x},${padTop + h} L${pts[0].x},${padTop + h} Z`;
  const labelEvery = labels ? Math.max(1, Math.ceil(labels.length / 7)) : 1;
  return (
    <Svg width={width} height={height}>
      <Defs>
        <LinearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={p.accent} stopOpacity={0.35} />
          <Stop offset="1" stopColor={p.accent} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      {[0, 0.5, 1].map((g) => (
        <Line key={g} x1={padX} x2={width - padX} y1={padTop + h * g} y2={padTop + h * g} stroke={p.border} strokeDasharray="3 5" />
      ))}
      <Path d={area} fill="url(#fill)" />
      <Path d={line} stroke={p.accent} strokeWidth={2.5} fill="none" strokeLinejoin="round" />
      {pts.map((pt, i) => (
        <Circle key={i} cx={pt.x} cy={pt.y} r={data.length > 40 ? 0 : 3.5} fill={p.accent} />
      ))}
      {labels?.map((l, i) =>
        i % labelEvery === 0 ? (
          <SvgText key={i} x={pts[i]?.x ?? 0} y={height - 4} fill={p.textMuted} fontSize={10} textAnchor="middle">
            {l}
          </SvgText>
        ) : null,
      )}
      <SvgText x={width - padX} y={10} fill={p.textMuted} fontSize={10} textAnchor="end">
        {`${Math.round(max * 10) / 10}${unit}`}
      </SvgText>
    </Svg>
  );
}

export function BarChart({
  data,
  labels,
  width,
  height = 90,
  highlightLast = true,
}: {
  data: number[];
  labels?: string[];
  width: number;
  height?: number;
  highlightLast?: boolean;
}) {
  const p = usePalette();
  const padBottom = labels ? 16 : 0;
  const max = Math.max(1, ...data);
  const gap = 4;
  const bw = Math.max(2, (width - gap * (data.length - 1)) / data.length);
  const h = height - padBottom;
  return (
    <Svg width={width} height={height}>
      {data.map((v, i) => {
        const bh = Math.max(v > 0 ? 3 : 2, (v / max) * h);
        const last = highlightLast && i === data.length - 1;
        return (
          <Rect
            key={i}
            x={i * (bw + gap)}
            y={h - bh}
            width={bw}
            height={bh}
            rx={Math.min(3, bw / 2)}
            fill={v > 0 ? p.accent : p.border}
            opacity={v > 0 ? (last ? 1 : 0.75) : 1}
          />
        );
      })}
      {labels?.map((l, i) =>
        l ? (
          <SvgText key={i} x={i * (bw + gap) + bw / 2} y={height - 2} fill={p.textMuted} fontSize={9} textAnchor="middle">
            {l}
          </SvgText>
        ) : null,
      )}
    </Svg>
  );
}
