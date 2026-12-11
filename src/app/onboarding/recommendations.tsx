import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { OnboardingShell } from '@/components/onboarding-shell';
import { Card, Row, SectionTitle, Txt, tap } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { goalLabel, recommendFor } from '@/data/programs';
import { usePalette } from '@/hooks/use-palette';
import { DAY_SHORT } from '@/lib/dates';
import { planFromTemplate } from '@/store/defaults';
import { useStore } from '@/store/store';

export default function Recommendations() {
  const { state, update } = useStore();
  const p = usePalette();
  const goal = state.profile.goal ?? 'improve-fitness';
  const { programs, workouts } = recommendFor(goal);
  const ranked = [...programs].sort((a, b) => Number(b.level === state.profile.level) - Number(a.level === state.profile.level));
  const [choice, setChoice] = useState<string>(ranked[0]?.id ?? 'custom');
  const days = [...state.profile.trainingDays].sort((a, b) => a - b);

  const rotation = choice === 'custom' ? workouts.map((w) => w.id) : ranked.find((r) => r.id === choice)!.rotation;

  const finish = () => {
    update((s) => {
      const plans: typeof s.plans = {};
      days.forEach((d, i) => {
        plans[d] = planFromTemplate(rotation[i % rotation.length]);
      });
      return { ...s, plans, profile: { ...s.profile, onboarded: true, welcome: 'new' } };
    });
  };

  return (
    <OnboardingShell step={8} title="Recommended for You" subtitle={`Based on your goal: ${goalLabel(goal)}`} cta="Start EVOLVING" onNext={finish}>
      <View style={{ gap: Spacing.sm }}>
        {ranked.map((prog) => (
          <Option key={prog.id} selected={choice === prog.id} onPress={() => setChoice(prog.id)} title={prog.name} body={prog.description} meta={`${prog.level} · ${prog.weeks} weeks · ${prog.perWeek}x a week`} />
        ))}
        <Option
          selected={choice === 'custom'}
          onPress={() => setChoice('custom')}
          title="Just the workouts"
          body={workouts.map((w) => w.name).join(', ')}
          meta="Rotate these on your training days"
        />
      </View>

      <SectionTitle title="Your week" />
      <Card style={{ gap: Spacing.sm }}>
        {days.map((d, i) => (
          <Row key={d}>
            <Txt variant="label" color="accent" style={{ width: 44 }}>{DAY_SHORT[d]}</Txt>
            <Txt variant="label">{planFromTemplate(rotation[i % rotation.length]).name}</Txt>
          </Row>
        ))}
      </Card>
      <Txt variant="caption" color="muted" align="center" style={{ marginTop: Spacing.md }}>
        You can change any workout, exercise or day later in Workouts.
      </Txt>
    </OnboardingShell>
  );

  function Option({ selected, onPress, title, body, meta }: { selected: boolean; onPress: () => void; title: string; body: string; meta: string }) {
    return (
      <Pressable
        onPress={() => {
          tap();
          onPress();
        }}
        style={[styles.option, { borderColor: selected ? p.accent : p.border, backgroundColor: selected ? p.accentDim : p.card }]}>
        <View style={{ flex: 1 }}>
          <Txt variant="heading">{title}</Txt>
          <Txt variant="caption" color="secondary">{body}</Txt>
          <Txt variant="caption" color="muted" style={{ marginTop: 4 }}>{meta}</Txt>
        </View>
        <Ionicons name={selected ? 'radio-button-on' : 'radio-button-off'} size={22} color={selected ? p.accent : p.textMuted} />
      </Pressable>
    );
  }
}

const styles = StyleSheet.create({
  option: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, borderWidth: 1.5, borderRadius: Radius.lg, padding: Spacing.lg },
});
