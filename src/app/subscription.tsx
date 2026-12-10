import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { APP_NAME } from '@/components/brand';
import { DottedBody } from '@/components/dotted-body';
import { Button, Card, FadeIn, Row, Txt, tap } from '@/components/ui';
import { PRIVACY_URL, TERMS_URL } from '@/constants/legal';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { recommendFor, type FitnessGoal } from '@/data/programs';
import { usePalette } from '@/hooks/use-palette';
import { ATHLETIC } from '@/lib/body';
import { addDays } from '@/lib/dates';
import { useStore } from '@/store/store';

// Pricing and trial length are business decisions; change them here.
// They must match the products set up in App Store Connect.
const TRIAL_DAYS = 7;
const PLANS = {
  yearly: { label: 'Yearly', price: 79.99, period: 'year' },
  monthly: { label: 'Monthly', price: 9.99, period: 'month' },
} as const;
type PlanId = keyof typeof PLANS;
const money = (n: number) => `$${n.toFixed(2)}`;

const PROMISE: Record<FitnessGoal, string> = {
  'build-muscle': 'More muscle',
  'lose-fat': 'Leaner',
  'gain-weight': 'Stronger and fuller',
  'improve-fitness': 'Fitter',
  'maintain-weight': 'Consistent and strong',
};

const OUTCOMES = [
  'Walk into every session knowing exactly what to do',
  'Watch your body move toward your dream body',
  'Build a habit that fits around your week',
  'Keep adding weight to the bar as you get stronger',
  'Stay on track with streaks and training-day reminders',
];

// Real reviews only. Add them here once people have used the app;
// the section stays hidden while this list is empty.
const REVIEWS: { quote: string; name: string }[] = [];

const COMPARE = {
  cols: [APP_NAME, 'Coffee', 'Trainer'],
  rows: [
    { label: 'Cost per month', cells: [`${money(PLANS.yearly.price / 12)}`, '~$120', '$200+'] },
    { label: 'Plans your workouts', cells: [true, false, true] },
    { label: 'Shows your dream body', cells: [true, false, false] },
    { label: 'Fits around your week', cells: [true, true, false] },
  ],
};

export default function SubscriptionScreen() {
  const { state } = useStore();
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [plan, setPlan] = useState<PlanId>('yearly');
  const [open, setOpen] = useState<number | null>(null);
  const [notice, setNotice] = useState(false);

  const goal = state.profile.goal ?? 'improve-fitness';
  const weeks = recommendFor(goal).programs[0]?.weeks ?? 8;
  const finish = addDays(new Date(), weeks * 7);
  const finishMonth = finish.toLocaleDateString('en-US', { month: 'long' });
  const finishDate = finish.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const trialEnd = addDays(new Date(), TRIAL_DAYS).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const chosen = PLANS[plan];
  const hasTrial = plan === 'yearly';
  const W = Math.min(width, MaxContentWidth);

  const FAQ = [
    { q: 'What does Premium include?', a: `${APP_NAME} PLUS gives you your full training plan, every program and workout, your Your Body vs Dream Body tracking, and progress analytics.` },
    { q: 'Can I get a refund?', a: 'Purchases are handled by Apple. You can request a refund at reportaproblem.apple.com.' },
    { q: 'What if I forget to cancel?', a: hasTrial ? `We'll send you a reminder 2 days before your free trial ends, so you're never charged by surprise.` : 'You can cancel any time in your Apple ID settings. You keep PLUS until the end of the period you paid for.' },
    { q: 'How do I cancel?', a: 'Open the Settings app on your iPhone, tap your name, then Subscriptions, then EVOLVED. Cancel at least 24 hours before the period ends.' },
    { q: 'Is it for beginners?', a: 'Yes. Every program starts from your level, and each exercise shows you how to do it.' },
    { q: 'When will I see results?', a: 'Most people feel stronger within 2 to 4 weeks of training consistently. Visible changes usually take 8 to 12 weeks.' },
    { q: 'What if I miss a day?', a: 'Nothing breaks. Your plan moves to your next training day and you pick up where you left off.' },
  ];

  const buy = () => {
    tap();
    // In-app purchases are connected in a later step. On success this should
    // also call scheduleTrialReminder(trial end date) from '@/lib/reminders'.
    setNotice(true);
  };

  return (
    <View style={{ flex: 1, backgroundColor: p.background }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 220 + insets.bottom }} showsVerticalScrollIndicator={false}>
        {/* 1. Personal promise */}
        <View style={{ alignItems: 'center' }}>
          <DottedBody gender={state.profile.gender} shape={state.profile.dreamShape ?? ATHLETIC} color={p.accent} width={W * 0.5} height={W * 1.0} />
          <Pressable accessibilityLabel="Close" onPress={() => router.back()} hitSlop={10} style={[styles.close, { top: insets.top + Spacing.sm }]}>
            <Ionicons name="close" size={22} color="#fff" />
          </Pressable>
        </View>
        <View style={styles.body}>
          <FadeIn>
            <Txt variant="title" align="center">{`${PROMISE[goal]} by ${finishMonth}`}</Txt>
            <Txt variant="caption" color="secondary" align="center" style={{ marginTop: 4 }}>
              {`${APP_NAME} PLUS builds your ${weeks}-week plan around your goal and your week.`}
            </Txt>
            <View style={[styles.datePill, { borderColor: p.accent, backgroundColor: p.accentDim }]}>
              <Txt variant="caption" color="secondary">Finish your path by</Txt>
              <Txt variant="label" color="accent">{finishDate}</Txt>
            </View>

            {/* 2. Plans with price anchoring */}
            <View style={{ gap: Spacing.sm, marginTop: Spacing.xl }}>
              {(Object.keys(PLANS) as PlanId[]).map((id) => {
                const pl = PLANS[id];
                const on = plan === id;
                return (
                  <Pressable
                    key={id}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: on }}
                    onPress={() => {
                      tap();
                      setPlan(id);
                    }}
                    style={[styles.plan, { borderColor: on ? p.accent : p.border, backgroundColor: on ? p.accentDim : p.card }]}>
                    <Ionicons name={on ? 'radio-button-on' : 'radio-button-off'} size={22} color={on ? p.accent : p.textMuted} />
                    <View style={{ flex: 1 }}>
                      <Txt variant="label">{pl.label}</Txt>
                      <Txt variant="caption" color="secondary">
                        {id === 'yearly' ? `${TRIAL_DAYS}-day free trial · just ${money(pl.price / 12)}/mo` : 'Billed monthly'}
                      </Txt>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Txt variant="heading">{money(pl.price)}</Txt>
                      <Txt variant="caption" color="secondary">{`per ${pl.period}`}</Txt>
                    </View>
                    {id === 'yearly' && (
                      <View style={[styles.badge, { backgroundColor: p.accent }]}>
                        <Txt variant="caption" style={{ color: p.onAccent, fontWeight: '800' }}>
                          {`SAVE ${Math.round((1 - PLANS.yearly.price / (PLANS.monthly.price * 12)) * 100)}%`}
                        </Txt>
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </View>

            {/* 3. Outcomes, not features */}
            <View style={{ gap: Spacing.sm, marginTop: Spacing.xl }}>
              {OUTCOMES.map((o) => (
                <Row key={o} style={{ alignItems: 'flex-start' }}>
                  <Ionicons name="checkmark-circle" size={20} color={p.accent} />
                  <Txt variant="body" style={{ flex: 1 }}>{o}</Txt>
                </Row>
              ))}
            </View>

            {/* 4. What it costs */}
            <Txt variant="heading" align="center" style={{ marginTop: Spacing.xxl, marginBottom: Spacing.md }}>What it costs</Txt>
            <Card style={{ padding: 0, overflow: 'hidden' }}>
              <View style={styles.tRow}>
                <View style={styles.tLabel} />
                {COMPARE.cols.map((c, i) => (
                  <View key={c} style={[styles.tCell, i === 0 && { backgroundColor: p.accentDim }]}>
                    <Txt variant="caption" color={i === 0 ? 'accent' : 'secondary'} style={{ fontWeight: '700' }}>{c}</Txt>
                  </View>
                ))}
              </View>
              {COMPARE.rows.map((r) => (
                <View key={r.label} style={[styles.tRow, { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: p.border }]}>
                  <View style={styles.tLabel}>
                    <Txt variant="caption" color="secondary">{r.label}</Txt>
                  </View>
                  {r.cells.map((c, i) => (
                    <View key={i} style={[styles.tCell, i === 0 && { backgroundColor: p.accentDim }]}>
                      {typeof c === 'string' ? (
                        <Txt variant="caption" style={{ fontWeight: i === 0 ? '700' : '400' }}>{c}</Txt>
                      ) : (
                        <Ionicons name={c ? 'checkmark' : 'close'} size={18} color={c ? p.accent : p.textMuted} />
                      )}
                    </View>
                  ))}
                </View>
              ))}
            </Card>
            <Txt variant="caption" color="muted" align="center" style={{ marginTop: 6 }}>
              Coffee and trainer costs are typical estimates.
            </Txt>

            {/* 5. Social proof: real reviews only */}
            {REVIEWS.length > 0 && (
              <>
                <Txt variant="heading" align="center" style={{ marginTop: Spacing.xxl, marginBottom: Spacing.md }}>What people say</Txt>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.sm }}>
                  {REVIEWS.map((r) => (
                    <Card key={r.name} style={{ width: 260 }}>
                      <Txt variant="label" color="accent">★★★★★</Txt>
                      <Txt variant="body" style={{ marginTop: 6 }}>{r.quote}</Txt>
                      <Txt variant="caption" color="secondary" style={{ marginTop: 6 }}>{r.name}</Txt>
                    </Card>
                  ))}
                </ScrollView>
              </>
            )}

            {/* 6. Questions */}
            <Txt variant="heading" align="center" style={{ marginTop: Spacing.xxl, marginBottom: Spacing.md }}>Questions</Txt>
            <View style={{ gap: Spacing.sm }}>
              {FAQ.map((f, i) => (
                <Pressable key={f.q} accessibilityRole="button" onPress={() => setOpen(open === i ? null : i)} style={[styles.faq, { backgroundColor: p.card, borderColor: open === i ? p.accent : p.border }]}>
                  <Row style={{ justifyContent: 'space-between' }}>
                    <Txt variant="label" style={{ flex: 1 }}>{f.q}</Txt>
                    <Ionicons name={open === i ? 'remove' : 'add'} size={18} color={p.textSecondary} />
                  </Row>
                  {open === i && <Txt variant="caption" color="secondary" style={{ marginTop: 6 }}>{f.a}</Txt>}
                </Pressable>
              ))}
            </View>
          </FadeIn>
        </View>
      </ScrollView>

      {/* 7 + 8. Reminder promise and a big CTA in thumb reach */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing.sm, borderTopColor: p.border, backgroundColor: p.background }]}>
        {hasTrial && (
          <View style={{ alignItems: 'center', marginBottom: 6 }}>
            <Row gap={6}>
              <Ionicons name="checkmark-circle" size={16} color={p.accent} />
              <Txt variant="label">Cancel before the trial ends and pay nothing.</Txt>
            </Row>
            <Row gap={6} style={{ marginTop: 2 }}>
              <Ionicons name="notifications" size={14} color={p.accent} />
              <Txt variant="caption" color="secondary">{`We'll remind you 2 days before your free trial ends (${trialEnd}).`}</Txt>
            </Row>
          </View>
        )}
        <Button title={hasTrial ? 'Try for $0.00' : `Subscribe for ${money(chosen.price)}/${chosen.period}`} onPress={buy} />
        <Txt variant="caption" color="muted" align="center" style={{ marginTop: 6 }}>
          {hasTrial
            ? `Free for ${TRIAL_DAYS} days, then ${money(chosen.price)} per ${chosen.period}. Renews automatically unless cancelled at least 24 hours before the end of the period.`
            : `${money(chosen.price)} per ${chosen.period}. Renews automatically unless cancelled at least 24 hours before the end of the period.`}
        </Txt>
        <Row style={{ justifyContent: 'center', marginTop: 4 }} gap={Spacing.md}>
          <Pressable accessibilityRole="button" onPress={() => setNotice(true)} hitSlop={8}>
            <Txt variant="caption" color="secondary" style={styles.link}>Restore Purchases</Txt>
          </Pressable>
          <Pressable accessibilityRole="link" onPress={() => Linking.openURL(TERMS_URL)} hitSlop={8}>
            <Txt variant="caption" color="secondary" style={styles.link}>Terms</Txt>
          </Pressable>
          <Pressable accessibilityRole="link" onPress={() => Linking.openURL(PRIVACY_URL)} hitSlop={8}>
            <Txt variant="caption" color="secondary" style={styles.link}>Privacy</Txt>
          </Pressable>
        </Row>
        {notice && (
          <Txt variant="caption" color="accent" align="center" style={{ marginTop: 4 }}>
            Payments aren't switched on in this build yet, so nothing was charged.
          </Txt>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  close: { position: 'absolute', left: Spacing.xl, width: 36, height: 36, borderRadius: 18, backgroundColor: '#0008', alignItems: 'center', justifyContent: 'center' },
  body: { paddingHorizontal: Spacing.xl, marginTop: -Spacing.lg, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  datePill: { alignSelf: 'center', alignItems: 'center', borderWidth: 1, borderRadius: Radius.lg, paddingHorizontal: Spacing.lg, paddingVertical: 6, marginTop: Spacing.md },
  plan: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, borderWidth: 1.5, borderRadius: Radius.lg, padding: Spacing.lg },
  badge: { position: 'absolute', top: -10, right: Spacing.lg, borderRadius: Radius.pill, paddingHorizontal: 8, paddingVertical: 2 },
  tRow: { flexDirection: 'row', alignItems: 'stretch' },
  tLabel: { flex: 1.5, padding: Spacing.sm, justifyContent: 'center' },
  tCell: { flex: 1, padding: Spacing.sm, alignItems: 'center', justifyContent: 'center' },
  faq: { borderWidth: 1, borderRadius: Radius.md, padding: Spacing.md },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: Spacing.xl, paddingTop: Spacing.md, borderTopWidth: StyleSheet.hairlineWidth },
  link: { textDecorationLine: 'underline' },
});
