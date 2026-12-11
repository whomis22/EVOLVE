import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Ellipse } from 'react-native-svg';

import { APP_NAME } from '@/components/brand';
import { DottedBody } from '@/components/dotted-body';
import { Button, Txt, tap, type IconName } from '@/components/ui';
import { PRIVACY_URL, TERMS_URL } from '@/constants/legal';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { REVIEWS } from '@/data/reviews';
import { usePalette } from '@/hooks/use-palette';
import { ATHLETIC } from '@/lib/body';
import { useStore } from '@/store/store';

// Prices and trial length must match the products set up in App Store Connect.
const TRIAL_DAYS = 5;
const PRICES = {
  plusMonthly: 4.99,
  plusYearly: 47.9, // shown as $3.99/month
  eliteMonthly: 7.99,
};
const money = (n: number) => `$${n.toFixed(2)}`;
const yearlyPerMonth = Math.floor((PRICES.plusYearly / 12) * 100) / 100;
const yearlySave = Math.round((1 - PRICES.plusYearly / (PRICES.plusMonthly * 12)) * 100);

type Tier = 'free' | 'plus' | 'elite';
type Cell = string | boolean | { check: true; note: string };

const ROWS: { icon: IconName; label: string; cells: [Cell, Cell, Cell] }[] = [
  {
    icon: 'barbell-outline',
    label: 'Workout library',
    cells: ['Basic', 'Full', 'Full'],
  },
  {
    icon: 'calendar-outline',
    label: 'Personalized weekly plan',
    cells: [false, true, true],
  },
  {
    icon: 'body-outline',
    label: 'Current + dream body visual',
    cells: ['Basic profile', true, { check: true, note: 'Advanced insights' }],
  },
  {
    icon: 'stats-chart',
    label: 'Progress tracking',
    cells: ['Basic', 'Detailed', 'Advanced analytics'],
  },
  {
    icon: 'notifications-outline',
    label: 'Reminders and streaks',
    cells: ['Basic', true, true],
  },
  {
    icon: 'color-wand-outline',
    label: 'Plan adjustments',
    cells: [false, 'Manual', 'Automatically adapts to progress'],
  },
];

const CARDS: Record<Tier, { title: string; lines: string[]; icon: IconName }> = {
  free: {
    title: 'FREE',
    icon: 'footsteps-outline',
    lines: ['Track your workouts and build healthy habits.'],
  },
  plus: {
    title: 'EVOLVE+',
    icon: 'stats-chart',
    lines: ['Personalized weekly workout plan', 'Current & dream body visual', 'Detailed progress tracking', 'Training-day reminders'],
  },
  elite: {
    title: 'ELITE',
    icon: 'trophy',
    lines: [
      'Everything in Evolve+ plus:',
      'Adaptive plans that adjust to your strength and progress',
      'Advanced body & strength analytics',
      'Deeper progress reports & health insights',
    ],
  },
};

export default function SubscriptionScreen() {
  const { state } = useStore();
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const [tier, setTier] = useState<Tier>('plus');
  const [yearly, setYearly] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const pick = (t: Tier) => {
    tap();
    setTier(t);
    setNotice(null);
  };

  const price = tier === 'elite' ? PRICES.eliteMonthly : yearly ? PRICES.plusYearly : PRICES.plusMonthly;
  const period = tier === 'plus' && yearly ? 'year' : 'month';

  const buy = () => {
    if (tier === 'free') {
      router.back();
      return;
    }
    // In-app purchases are connected in a later step. On success this should
    // also call scheduleTrialReminder(trial end date) from '@/lib/reminders'.
    setNotice("Payments aren't switched on in this build yet, so nothing was charged.");
  };
  const restore = () => {
    tap();
    setNotice("Payments aren't switched on in this build yet, so there is nothing to restore.");
  };

  const heading = ['Choose the plan', 'that fits '];
  const sub = 'Track, plan and achieve your goals.';

  // Call to action with the price terms and links Apple requires. Shown after the table and again at the end.
  const cta = (
    <>
      <Button title={tier === 'free' ? 'Continue with Free' : `Start ${TRIAL_DAYS} Day Free Trial`} onPress={buy} style={{ marginTop: Spacing.xl }} />
      <Txt variant="caption" color="secondary" align="center" style={{ marginTop: Spacing.sm }}>
        {`${TRIAL_DAYS} days free for Evolve+ and Elite plans`}
      </Txt>
      {tier !== 'free' ? (
        <Txt variant="caption" color="muted" align="center" style={{ marginTop: 4, fontSize: 11 }}>
          {`Free for ${TRIAL_DAYS} days, then ${money(price)} per ${period}. Renews automatically unless cancelled at least 24 hours before the end of the period. Cancel any time in your Apple ID settings.`}
        </Txt>
      ) : null}
      <View style={styles.links}>
        <Pressable accessibilityRole="button" onPress={restore} hitSlop={8}>
          <Txt variant="caption" color="secondary" style={styles.link}>
            Restore Purchases
          </Txt>
        </Pressable>
        <Txt variant="caption" color="muted">
          |
        </Txt>
        <Pressable accessibilityRole="link" onPress={() => Linking.openURL(TERMS_URL)} hitSlop={8}>
          <Txt variant="caption" color="secondary" style={styles.link}>
            Terms
          </Txt>
        </Pressable>
        <Txt variant="caption" color="muted">
          |
        </Txt>
        <Pressable accessibilityRole="link" onPress={() => Linking.openURL(PRIVACY_URL)} hitSlop={8}>
          <Txt variant="caption" color="secondary" style={styles.link}>
            Privacy
          </Txt>
        </Pressable>
      </View>
      {notice ? (
        <Txt variant="caption" color="accent" align="center" style={{ marginTop: Spacing.sm }}>
          {notice}
        </Txt>
      ) : null}
    </>
  );

  return (
    <View style={{ flex: 1, backgroundColor: p.background }}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + Spacing.sm,
          paddingBottom: insets.bottom + Spacing.xl,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.page}>
          {/* Header: wordmark, headline and the floating figure with glowing rings */}
          <View style={styles.hero}>
            <View pointerEvents="none" style={styles.figure}>
              <Svg width={190} height={240} style={StyleSheet.absoluteFill}>
                <Ellipse cx={95} cy={92} rx={88} ry={18} stroke={p.accent} strokeOpacity={0.55} strokeWidth={1.4} fill="none" />
                <Ellipse cx={95} cy={150} rx={78} ry={15} stroke={p.accent} strokeOpacity={0.45} strokeWidth={1.2} fill="none" />
              </Svg>
              <DottedBody gender={state.profile.gender} shape={ATHLETIC} color={p.accent} width={120} height={240} spin />
            </View>
            <Pressable
              accessibilityLabel="Close"
              accessibilityRole="button"
              onPress={() => router.back()}
              hitSlop={10}
              style={[styles.back, { borderColor: p.border }]}
            >
              <Ionicons name="chevron-back" size={20} color={p.text} />
            </Pressable>
            <Txt variant="label" style={styles.wordmark}>
              {APP_NAME.split('').join(' ')}
            </Txt>
            <Txt variant="title" style={styles.headline}>
              {`${heading[0]}\n${heading[1]}`}
              <Txt variant="title" color="accent" style={styles.headline}>
                you
              </Txt>
            </Txt>
            <Txt variant="caption" color="secondary" style={{ marginTop: 6 }}>
              {sub}
            </Txt>
          </View>

          <Animated.View entering={FadeIn}>
            <CompareTable tier={tier} />
            <View style={styles.priceRow}>
              {(
                [
                  ['free', 'Free', ''],
                  ['plus', money(yearly ? yearlyPerMonth : PRICES.plusMonthly), '/month'],
                  ['elite', money(PRICES.eliteMonthly), '/month'],
                ] as const
              ).map(([t, big, small]) => {
                const on = tier === t;
                return (
                  <Pressable
                    key={t}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: on }}
                    onPress={() => pick(t)}
                    style={[
                      styles.priceCell,
                      {
                        backgroundColor: on ? p.accent : p.card,
                        borderColor: on ? p.accent : p.border,
                      },
                    ]}
                  >
                    <Txt
                      variant="heading"
                      style={{
                        color: on ? p.onAccent : p.text,
                        fontWeight: '800',
                      }}
                    >
                      {big}
                    </Txt>
                    {small ? (
                      <Txt variant="caption" style={{ color: on ? p.onAccent : p.text }}>
                        {small}
                      </Txt>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
            <Pressable
              accessibilityRole="switch"
              accessibilityState={{ checked: yearly }}
              onPress={() => {
                pick('plus');
                setYearly((y) => !y);
              }}
              style={[
                styles.yearlyPill,
                {
                  borderColor: yearly ? p.accent : p.border,
                  backgroundColor: p.card,
                },
              ]}
            >
              <Ionicons name={yearly ? 'checkmark-circle' : 'pricetag-outline'} size={18} color={p.accent} />
              <View>
                <Txt variant="caption" style={{ fontWeight: '700' }}>{`Yearly Evolve+ option: ${money(yearlyPerMonth)}/month`}</Txt>
                <Txt variant="caption" color="secondary">{`billed annually at ${money(PRICES.plusYearly)} (${yearlySave}% off)`}</Txt>
              </View>
            </Pressable>
          </Animated.View>

          {cta}

          {/* Plan details: the same three tiers as cards */}
          <Txt variant="heading" style={styles.section}>
            Find the perfect plan for{' '}
            <Txt variant="heading" color="accent">
              you
            </Txt>
          </Txt>
          <Txt variant="caption" color="secondary" style={{ marginBottom: Spacing.lg }}>
            More features. Bigger results.
          </Txt>
          <View style={{ gap: Spacing.lg }}>
            <TierCard tier="free" on={tier === 'free'} onPress={() => pick('free')} price="Free" />
            <TierCard
              tier="plus"
              on={tier === 'plus'}
              onPress={() => pick('plus')}
              badge="MOST POPULAR"
              price={money(yearly ? yearlyPerMonth : PRICES.plusMonthly)}
              per="/month"
              footer={
                <Pressable
                  accessibilityRole="switch"
                  accessibilityState={{ checked: yearly }}
                  onPress={() => {
                    pick('plus');
                    setYearly((y) => !y);
                  }}
                  style={[styles.yearlyInline, { borderColor: yearly ? p.accent : p.border }]}
                >
                  <Ionicons name={yearly ? 'checkmark-circle' : 'ellipse-outline'} size={18} color={yearly ? p.accent : p.textMuted} />
                  <Txt variant="caption" style={{ flex: 1 }}>
                    {`Pay yearly: ${money(yearlyPerMonth)}/month, billed ${money(PRICES.plusYearly)} (${yearlySave}% off)`}
                  </Txt>
                </Pressable>
              }
            />
            <TierCard tier="elite" on={tier === 'elite'} onPress={() => pick('elite')} price={money(PRICES.eliteMonthly)} per="/month" gold />
          </View>

          {/* Reviews: real ones only (see src/data/reviews.ts) */}
          {REVIEWS.length > 0 ? (
            <>
              <Txt variant="heading" style={styles.section}>
                What members say
              </Txt>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{
                  gap: Spacing.sm,
                  paddingRight: Spacing.lg,
                }}
              >
                {REVIEWS.map((r) => (
                  <View key={r.name + r.quote} style={[styles.review, { backgroundColor: p.card, borderColor: p.border }]}>
                    <Txt variant="label" style={{ color: p.gold }}>
                      {'★'.repeat(r.stars)}
                    </Txt>
                    <Txt variant="body" style={{ marginTop: 6 }}>{`“${r.quote}”`}</Txt>
                    <Txt variant="caption" color="secondary" style={{ marginTop: 8 }}>
                      {r.detail ? `${r.name} · ${r.detail}` : r.name}
                    </Txt>
                  </View>
                ))}
              </ScrollView>
            </>
          ) : __DEV__ ? (
            <View style={[styles.review, styles.reviewEmpty, { borderColor: p.border }]}>
              <Txt variant="label" color="secondary">
                What members say
              </Txt>
              <Txt variant="caption" color="muted" style={{ marginTop: 4 }}>
                Real reviews from your testers go in src/data/reviews.ts and show here. This note only appears in development.
              </Txt>
            </View>
          ) : null}

          {/* Second call to action at the end of the page */}
          {cta}
        </View>
      </ScrollView>
    </View>
  );
}

function TierCard({
  tier,
  on,
  onPress,
  price,
  per,
  badge,
  gold,
  footer,
}: {
  tier: Tier;
  on: boolean;
  onPress: () => void;
  price: string;
  per?: string;
  badge?: string;
  gold?: boolean;
  footer?: React.ReactNode;
}) {
  const p = usePalette();
  const c = CARDS[tier];
  const tint = gold ? p.gold : p.accent;
  const border = on ? tint : gold ? 'rgba(255,196,77,0.45)' : p.border;
  const multi = c.lines.length > 1;
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={[
        styles.tier,
        {
          borderColor: border,
          backgroundColor: on && !gold ? 'rgba(255, 79, 178, 0.10)' : p.card,
          shadowColor: tint,
          shadowOpacity: on ? 0.7 : 0,
        },
      ]}
    >
      {badge ? (
        <View style={[styles.badge, { backgroundColor: p.accent }]}>
          <Txt variant="caption" style={{ color: p.onAccent, fontWeight: '800', fontSize: 10 }}>
            {badge}
          </Txt>
        </View>
      ) : null}
      <View style={styles.tierRow}>
        <View style={styles.tierIcon}>
          <Ionicons name={c.icon} size={tier === 'free' ? 34 : 38} color={tier === 'free' ? p.text : tint} />
        </View>
        <View style={{ flex: 1 }}>
          <Txt variant="heading" style={{ color: gold ? p.gold : p.text, fontWeight: '800' }}>
            {c.title}
          </Txt>
          {multi ? (
            <View style={{ gap: 3, marginTop: 4 }}>
              {c.lines.map((l) => (
                <View
                  key={l}
                  style={{
                    flexDirection: 'row',
                    gap: 6,
                    alignItems: 'flex-start',
                  }}
                >
                  <Ionicons name="checkmark-circle" size={14} color={tint} style={{ marginTop: 1 }} />
                  <Txt variant="caption" style={{ flex: 1 }}>
                    {l}
                  </Txt>
                </View>
              ))}
            </View>
          ) : (
            <Txt variant="caption" color="secondary" style={{ marginTop: 2 }}>
              {c.lines[0]}
            </Txt>
          )}
        </View>
        <View style={[styles.tierPrice, { borderLeftColor: p.border }]}>
          <Txt variant="heading" style={{ fontWeight: '800' }}>
            {price}
          </Txt>
          {per ? <Txt variant="caption">{per}</Txt> : null}
        </View>
      </View>
      {footer ? <View style={{ marginTop: Spacing.md }}>{footer}</View> : null}
    </Pressable>
  );
}

function CompareTable({ tier }: { tier: Tier }) {
  const p = usePalette();
  const col = (i: number) => (i === 1 ? { backgroundColor: 'rgba(255, 79, 178, 0.18)' } : null);
  const sel = (i: number) => (['free', 'plus', 'elite'] as const)[i] === tier;
  return (
    <View style={[styles.table, { borderColor: p.border, backgroundColor: p.card }]}>
      <View style={[styles.badge, styles.tableBadge, { backgroundColor: p.accent }]}>
        <Txt variant="caption" style={{ color: p.onAccent, fontWeight: '800', fontSize: 10 }}>
          BEST VALUE
        </Txt>
      </View>
      <View style={styles.tRow}>
        <View style={styles.tLabel} />
        {['FREE', 'EVOLVE+', 'ELITE'].map((h, i) => (
          <View key={h} style={[styles.tCell, styles.tHead, col(i), sel(i) && { borderBottomColor: p.accent, borderBottomWidth: 2 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
              {i === 2 ? <Ionicons name="trophy" size={12} color={p.gold} /> : null}
              <Txt variant="caption" style={{ fontWeight: '800', color: i === 2 ? p.gold : p.text }}>
                {h}
              </Txt>
            </View>
          </View>
        ))}
      </View>
      {ROWS.map((r) => (
        <View
          key={r.label}
          style={[
            styles.tRow,
            {
              borderTopWidth: StyleSheet.hairlineWidth,
              borderTopColor: p.border,
            },
          ]}
        >
          <View style={[styles.tLabel, { flexDirection: 'row', alignItems: 'center', gap: 6 }]}>
            <Ionicons name={r.icon} size={16} color={p.accent} />
            <Txt variant="caption" style={{ flex: 1, fontSize: 11 }}>
              {r.label}
            </Txt>
          </View>
          {r.cells.map((c, i) => (
            <View key={i} style={[styles.tCell, col(i)]}>
              {typeof c === 'string' ? (
                <Txt variant="caption" align="center" style={{ fontSize: 11 }}>
                  {c}
                </Txt>
              ) : typeof c === 'boolean' ? (
                c ? (
                  <Ionicons name="checkmark" size={18} color={p.accent} />
                ) : (
                  <Txt variant="caption" color="muted">
                    —
                  </Txt>
                )
              ) : (
                <>
                  <Ionicons name="checkmark" size={16} color={p.accent} />
                  <Txt variant="caption" color="secondary" align="center" style={{ fontSize: 10 }}>
                    {c.note}
                  </Txt>
                </>
              )}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    paddingHorizontal: Spacing.lg,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  hero: {
    minHeight: 210,
    justifyContent: 'flex-end',
    paddingBottom: Spacing.lg,
  },
  figure: {
    position: 'absolute',
    right: -10,
    top: -6,
    width: 190,
    height: 240,
    alignItems: 'center',
  },
  back: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmark: {
    letterSpacing: 4,
    fontWeight: '400',
    marginBottom: Spacing.md,
    marginTop: 52,
  },
  headline: { fontSize: 28, lineHeight: 33, fontWeight: '800' },
  tier: {
    borderWidth: 1.5,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 0 },
  },
  tierRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  tierIcon: { width: 52, alignItems: 'center' },
  tierPrice: {
    borderLeftWidth: 1,
    paddingLeft: Spacing.md,
    minWidth: 78,
    alignItems: 'center',
    alignSelf: 'stretch',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -10,
    alignSelf: 'center',
    borderRadius: Radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 2,
    zIndex: 2,
  },
  yearlyInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 8,
  },
  table: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    overflow: 'visible',
    marginTop: Spacing.sm,
  },
  tableBadge: { left: '45.5%', alignSelf: undefined },
  tRow: { flexDirection: 'row', alignItems: 'stretch' },
  tLabel: {
    flex: 1.45,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 10,
    justifyContent: 'center',
  },
  tCell: {
    flex: 1,
    paddingHorizontal: 4,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tHead: { paddingVertical: 12 },
  priceRow: { flexDirection: 'row', gap: 6, marginTop: Spacing.sm },
  priceCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingVertical: Spacing.md,
    minHeight: 64,
  },
  section: { marginTop: Spacing.xxl, marginBottom: 4, fontWeight: '800' },
  review: {
    width: 260,
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.md,
  },
  reviewEmpty: { width: '100%', borderStyle: 'dashed', marginTop: Spacing.xxl },
  yearlyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    alignSelf: 'center',
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    marginTop: Spacing.md,
  },
  links: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  link: { textDecorationLine: 'underline' },
});
