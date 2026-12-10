import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { MaxContentWidth, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { nudge } from '@/lib/body';
import type { BodyShape, Gender } from '@/store/types';
import { DottedBody } from './dotted-body';
import { Txt, tap, type IconName } from './ui';

/** Big dotted figure with +/- controls to fine-tune size and muscle. */
export function BodyAdjuster({ gender, shape, onChange }: { gender: Gender; shape: BodyShape; onChange: (s: BodyShape) => void }) {
  const p = usePalette();
  const { width, height } = useWindowDimensions();
  const w = Math.min(width, MaxContentWidth) - Spacing.xl * 2 - 56;
  const h = Math.min(height * 0.5, w * 1.5);
  return (
    <View style={styles.row}>
      <DottedBody gender={gender} shape={shape} color={p.accent} width={w} height={h} density={1600} />
      <View style={styles.controls}>
        <Control icon="add" label="Size" onPress={() => onChange(nudge(shape, 'fat', 0.07))} />
        <Control icon="remove" label="" onPress={() => onChange(nudge(shape, 'fat', -0.07))} />
        <View style={{ height: Spacing.lg }} />
        <Control icon="add" label="Muscle" onPress={() => onChange(nudge(shape, 'muscle', 0.08))} />
        <Control icon="remove" label="" onPress={() => onChange(nudge(shape, 'muscle', -0.08))} />
      </View>
    </View>
  );
}

function Control({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const p = usePalette();
  return (
    <View style={{ alignItems: 'center' }}>
      {label ? <Txt variant="caption" color="secondary" style={{ marginBottom: 4 }}>{label}</Txt> : null}
      <Pressable
        accessibilityLabel={`${icon === 'add' ? 'More' : 'Less'} ${label}`}
        onPress={() => {
          tap();
          onPress();
        }}
        style={({ pressed }) => [styles.btn, { borderColor: p.border, backgroundColor: p.card }, pressed && { opacity: 0.6 }]}>
        <Ionicons name={icon} size={18} color={p.text} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  controls: { width: 56, alignItems: 'center', gap: Spacing.sm },
  btn: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
