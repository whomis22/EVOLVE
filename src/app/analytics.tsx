import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { BarChart, LineChart } from '@/components/charts';
import { Card, EmptyState, FadeIn, Row, Screen, ScreenHeader, SectionTitle, Segmented, StatTile, Txt } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { exerciseById } from '@/data/exercises';
import { usePalette } from '@/hooks/use-palette';
import { addDays, DAY_SHORT, dayKey, formatShortDate, fromKey, lastNDays, weekdayIndex } from '@/lib/dates';
import { useStore } from '@/store/store';
import { currentWeight, logsInRange, strengthChanges, weightsInRange, type Range } from '@/store/stats';

export default function AnalyticsScreen() {
  const { state } = useStore();
  const p = usePalette();
  const { width } = useWindowDimensions();
  const [range, setRange] = useState<Range>('week');
  const chartW = Math.min(width, MaxContentWidth) - Spacing.xl * 2 - Spacing.lg * 2;

  const logs = logsInRange(state.logs, range);
  const weights = weightsInRange(state, range);
  const weight = currentWeight(state);
  const change = weights.length >= 2 ? Math.round((weights[weights.length - 1].value - weights[0].value) * 10) / 10 : null;
  const calories = logs.reduce((s, l) => s + l.calories, 0);
  const strength = strengthChanges(logs).slice(0, 4);

  // Consistency: workouts per bucket (days for week, weeks for month, months for year).
  const buckets: { label: string; count: number }[] = (() => {
    if (range === 'week') {
      return lastNDays(7).map((k) => ({
        label: DAY_SHORT[weekdayIndex(fromKey(k))],
        count: logs.filter((l) => dayKey(new Date(l.finishedAt)) === k).length,
      }));
    }
    if (range === 'month') {
      return [3, 2, 1, 0].map((w) => {
        const end = addDays(new Date(), -w * 7);
        const start = addDays(end, -6);
        return {
          label: formatShortDate(dayKey(start)),
          count: logs.filter((l) => {
            const d = new Date(l.finishedAt);
            return d >= new Date(dayKey(start)) && d <= addDays(new Date(dayKey(end)), 1);
          }).length,
        };
      });
    }
    const now = new Date();
    return Array.from({ length: 12 }, (_, i) => {
      const m = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1);
      return {
        label: m.toLocaleDateString(undefined, { month: 'narrow' }),
        count: logs.filter((l) => {
          const d = new Date(l.finishedAt);
          return d.getFullYear() === m.getFullYear() && d.getMonth() === m.getMonth();
        }).length,
      };
    });
  })();
  const activeBuckets = buckets.filter((b) => b.count > 0).length;

  const rangeWord = range === 'week' ? 'this week' : range === 'month' ? 'this month' : 'this year';

  return (
    <Screen>
      <ScreenHeader title="Analytics" back />
      <Segmented
        value={range}
        onChange={setRange}
        options={[
          { value: 'week', label: 'Week' },
          { value: 'month', label: 'Month' },
          { value: 'year', label: 'Year' },
        ]}
      />

      <FadeIn key={range}>
        <SectionTitle title="Your Progress" />
        <Card>
          <Row style={{ justifyContent: 'space-between', marginBottom: Spacing.sm }}>
            <Txt variant="label" color="secondary">Weight</Txt>
            {change != null ? (
              <Row gap={4}>
                <Txt variant="label" color="accent">{`${change > 0 ? '+' : ''}${change} kg`}</Txt>
                <Ionicons name={change >= 0 ? 'trending-up' : 'trending-down'} size={16} color={p.accent} />
              </Row>
            ) : null}
          </Row>
          {weights.length >= 2 ? (
            <LineChart data={weights.map((w) => w.value)} labels={weights.map((w) => formatShortDate(w.date))} width={chartW} height={150} unit=" kg" />
          ) : (
            <EmptyState icon="analytics" title="No weight trend yet" body={`Log your weight on at least two days ${rangeWord} to see this graph.`} />
          )}
        </Card>

        <Row gap={Spacing.sm} style={{ marginTop: Spacing.md }}>
          <StatTile icon="scale" value={weight != null ? `${weight} kg` : '—'} label="Current Weight" />
          <StatTile icon="swap-vertical" value={change != null ? `${change > 0 ? '+' : ''}${change} kg` : '—'} label={change != null && change > 0 ? 'Gained' : 'Lost'} />
          <StatTile icon="flame" value={calories.toLocaleString()} label="Calories Burned" />
        </Row>

        <SectionTitle title="Workout Consistency" />
        <Card>
          <Row style={{ justifyContent: 'space-between', marginBottom: Spacing.md }}>
            <View>
              <Txt variant="stat">{logs.length}</Txt>
              <Txt variant="caption" color="secondary">Total workouts {rangeWord}</Txt>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Txt variant="stat">{Math.round((activeBuckets / buckets.length) * 100)}%</Txt>
              <Txt variant="caption" color="secondary">
                {range === 'week' ? 'Days trained' : range === 'month' ? 'Weeks trained' : 'Months trained'}
              </Txt>
            </View>
          </Row>
          <BarChart data={buckets.map((b) => b.count)} labels={buckets.map((b) => b.label)} width={chartW} height={100} />
        </Card>

        <SectionTitle title="Strength Improvements" />
        <Card style={{ gap: Spacing.md }}>
          {strength.length === 0 ? (
            <EmptyState icon="barbell" title="Nothing to compare yet" body="Log weights on the same exercise across two workouts to see your gains." />
          ) : (
            strength.map((s) => (
              <Row key={s.exerciseId}>
                <Txt variant="label" style={{ flex: 1 }}>{exerciseById(s.exerciseId)?.name}</Txt>
                <Txt variant="caption" color="secondary">{`${s.first} → ${s.last} kg`}</Txt>
                <Txt variant="label" color={s.change >= 0 ? 'accent' : 'danger'}>{`${s.change > 0 ? '+' : ''}${s.change}`}</Txt>
              </Row>
            ))
          )}
        </Card>

        <Card style={{ marginTop: Spacing.lg }}>
          <Row>
            <Ionicons name="star" size={22} color={p.gold} />
            <View style={{ flex: 1 }}>
              <Txt variant="label">{logs.length > 0 ? "You're on track!" : 'Your summary'}</Txt>
              <Txt variant="caption" color="secondary">
                {logs.length > 0
                  ? `${logs.length} workout${logs.length === 1 ? '' : 's'} and ${logs.reduce((s, l) => s + l.durationMin, 0)} minutes ${rangeWord}. Keep going.`
                  : `No workouts logged ${rangeWord} yet. Start one from Home.`}
              </Txt>
            </View>
            <Ionicons name="heart-outline" size={20} color={p.accent} />
          </Row>
        </Card>
      </FadeIn>
    </Screen>
  );
}
