import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Accents, MaxContentWidth, Radius, Spacing, type AccountTheme } from '@/constants/theme';
import { currentShapeFrom } from '@/lib/body';
import { DottedBody } from './dotted-body';
import { Txt, tap } from './ui';

/** Pink (women's) and blue (men's) figures side by side to pick from. */
export function ThemeChooser({ value, onChange }: { value: AccountTheme; onChange: (t: AccountTheme) => void }) {
  const { width } = useWindowDimensions();
  const w = (Math.min(width, MaxContentWidth) - Spacing.xl * 2 - Spacing.md) / 2;
  const options: { t: AccountTheme; label: string; gender: 'female' | 'male' }[] = [
    { t: 'pink', label: 'Pink', gender: 'female' },
    { t: 'blue', label: 'Blue', gender: 'male' },
  ];
  return (
    <View style={{ flexDirection: 'row', gap: Spacing.md }}>
      {options.map((o) => {
        const c = Accents[o.t].accent;
        const on = value === o.t;
        return (
          <Pressable
            key={o.t}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            onPress={() => {
              tap();
              onChange(o.t);
            }}
            style={[styles.card, { width: w, borderColor: on ? c : '#26262A' }]}>
            <DottedBody gender={o.gender} shape={currentShapeFrom(o.gender, null, null)} color={c} width={w - 2} height={w * 1.7} density={1100} interactive={false} />
            <View style={[styles.pill, { borderColor: c, backgroundColor: on ? c : 'transparent' }]}>
              <Txt variant="label" style={{ color: on ? '#000' : c }}>{o.label}</Txt>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1.5, borderRadius: Radius.lg, alignItems: 'center', paddingBottom: Spacing.md, overflow: 'hidden', backgroundColor: '#0A0A0C' },
  pill: { borderWidth: 1.5, borderRadius: Radius.pill, paddingHorizontal: 22, paddingVertical: 6, marginTop: Spacing.sm },
});
