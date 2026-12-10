import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { APP_NAME } from '@/components/brand';
import { Button, Card, FadeIn, Row, Screen, ScreenHeader, Txt, tap } from '@/components/ui';
import { PRIVACY_URL, TERMS_URL } from '@/constants/legal';
import { Radius, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { PLAN_LABEL } from '@/lib/plan';
import { useStore } from '@/store/store';

const BENEFITS = ['Unlimited body visualisation', 'Advanced measurements', 'Progress comparisons', 'Priority support'];

// Prices from the design. Final pricing and the payment provider are still to be confirmed.
const PLANS = [
  { id: 'plus-monthly' as const, label: 'Monthly', price: '$9.99', per: '/mo', note: '' },
  { id: 'plus-annual' as const, label: 'Annual', price: '$79.99', per: '/yr', note: 'Save 33%' },
];

export default function SubscriptionScreen() {
  const { state } = useStore();
  const p = usePalette();
  const [choice, setChoice] = useState<(typeof PLANS)[number]['id']>('plus-annual');
  const [notice, setNotice] = useState(false);
  const current = state.subscription.plan;

  return (
    <Screen>
      <ScreenHeader title={`${APP_NAME} PLUS`} subtitle="Unlock your full potential" back />
      <FadeIn>
        <Card style={{ gap: Spacing.md }}>
          {BENEFITS.map((b) => (
            <Row key={b}>
              <Ionicons name="checkmark-circle" size={20} color={p.accent} />
              <Txt variant="label">{b}</Txt>
            </Row>
          ))}
        </Card>

        <Row gap={Spacing.md} style={{ marginTop: Spacing.xl }}>
          {PLANS.map((pl) => {
            const on = choice === pl.id;
            return (
              <Pressable
                key={pl.id}
                onPress={() => {
                  tap();
                  setChoice(pl.id);
                }}
                style={[styles.plan, { borderColor: on ? p.accent : p.border, backgroundColor: on ? p.accentDim : p.card }]}>
                <Txt variant="caption" color="secondary">{pl.label}</Txt>
                <Txt variant="title">
                  {pl.price}
                  <Txt variant="caption" color="secondary">{` ${pl.per}`}</Txt>
                </Txt>
                {pl.note ? (
                  <View style={[styles.save, { backgroundColor: p.accent }]}>
                    <Txt variant="caption" style={{ color: p.onAccent, fontWeight: '700' }}>{pl.note}</Txt>
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </Row>

        <Txt variant="caption" color="secondary" align="center" style={{ marginTop: Spacing.lg }}>
          {`Current plan: ${PLAN_LABEL[current]}`}
        </Txt>
        <Button title={current === 'free' ? 'Upgrade Now' : 'Change plan'} onPress={() => setNotice(true)} style={{ marginTop: Spacing.md }} />
        <Pressable accessibilityRole="button" onPress={() => setNotice(true)} style={{ alignSelf: 'center', padding: Spacing.md }}>
          <Txt variant="label" color="secondary">Restore Purchases</Txt>
        </Pressable>
        <Txt variant="caption" color="muted" align="center">
          {`Billed ${PLANS.find((x) => x.id === choice)!.price} ${choice === 'plus-annual' ? 'per year' : 'per month'}. Renews automatically unless cancelled at least 24 hours before the end of the period. Manage or cancel any time in your Apple ID settings.`}
        </Txt>
        <Row style={{ justifyContent: 'center', marginTop: Spacing.sm }}>
          <Pressable accessibilityRole="link" onPress={() => Linking.openURL(TERMS_URL)} hitSlop={8}>
            <Txt variant="caption" color="secondary" style={{ textDecorationLine: 'underline' }}>Terms of Use</Txt>
          </Pressable>
          <Txt variant="caption" color="muted">·</Txt>
          <Pressable accessibilityRole="link" onPress={() => Linking.openURL(PRIVACY_URL)} hitSlop={8}>
            <Txt variant="caption" color="secondary" style={{ textDecorationLine: 'underline' }}>Privacy Policy</Txt>
          </Pressable>
        </Row>
        {notice && (
          <Card style={{ marginTop: Spacing.md }}>
            <Txt variant="caption" color="secondary">
              Payments aren't switched on in this build yet, so you haven't been charged. In-app purchases will be connected before launch.
            </Txt>
          </Card>
        )}
      </FadeIn>
    </Screen>
  );
}

const styles = StyleSheet.create({
  plan: { flex: 1, borderWidth: 1.5, borderRadius: Radius.lg, padding: Spacing.lg, gap: 4, minHeight: 110 },
  save: { alignSelf: 'flex-start', borderRadius: Radius.pill, paddingHorizontal: 8, paddingVertical: 2, marginTop: 4 },
});
