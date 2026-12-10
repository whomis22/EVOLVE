import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import type { Difficulty } from '@/data/exercises';
import { GOALS, type FitnessGoal } from '@/data/programs';
import { usePalette } from '@/hooks/use-palette';
import { DAY_SHORT } from '@/lib/dates';
import { Txt, tap, type IconName } from './ui';

export function GoalPicker({ value, onChange }: { value: FitnessGoal | null; onChange: (g: FitnessGoal) => void }) {
  const p = usePalette();
  return (
    <View style={{ gap: Spacing.sm }}>
      {GOALS.map((g) => {
        const active = g.id === value;
        return (
          <Pressable
            key={g.id}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            onPress={() => {
              tap();
              onChange(g.id);
            }}
            style={[styles.goal, { backgroundColor: active ? p.accentDim : p.card, borderColor: active ? p.accent : p.border }]}>
            <View style={[styles.goalIcon, { backgroundColor: p.accentDim }]}>
              <Ionicons name={g.icon as IconName} size={18} color={p.accent} />
            </View>
            <Txt variant="label" style={{ flex: 1 }}>{g.label}</Txt>
            {active && <Ionicons name="checkmark-circle" size={20} color={p.accent} />}
          </Pressable>
        );
      })}
    </View>
  );
}

export function DayPicker({ value, onChange }: { value: number[]; onChange: (d: number[]) => void }) {
  const p = usePalette();
  return (
    <View style={styles.days}>
      {DAY_SHORT.map((label, d) => {
        const on = value.includes(d);
        return (
          <Pressable
            key={d}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: on }}
            accessibilityLabel={label}
            onPress={() => {
              tap();
              onChange(on ? value.filter((x) => x !== d) : [...value, d].sort((a, b) => a - b));
            }}
            style={[styles.day, { backgroundColor: on ? p.accent : p.card, borderColor: on ? p.accent : p.border }]}>
            <Txt variant="caption" style={{ color: on ? p.onAccent : p.textSecondary, fontWeight: '700' }}>
              {label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

export function LevelPicker({ value, onChange }: { value: Difficulty; onChange: (l: Difficulty) => void }) {
  const p = usePalette();
  const levels: Difficulty[] = ['Beginner', 'Intermediate', 'Advanced'];
  return (
    <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
      {levels.map((l) => {
        const on = l === value;
        return (
          <Pressable
            key={l}
            onPress={() => {
              tap();
              onChange(l);
            }}
            style={[styles.level, { backgroundColor: on ? p.accentDim : p.card, borderColor: on ? p.accent : p.border }]}>
            <Txt variant="caption" color={on ? 'accent' : 'secondary'} style={{ fontWeight: '700' }}>
              {l}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  goal: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, borderWidth: 1, borderRadius: Radius.md, padding: Spacing.md },
  goalIcon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  days: { flexDirection: 'row', justifyContent: 'space-between', gap: 6 },
  day: { flex: 1, aspectRatio: 1, maxWidth: 52, borderRadius: Radius.pill, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  level: { flex: 1, borderWidth: 1, borderRadius: Radius.pill, paddingVertical: 10, alignItems: 'center' },
});
