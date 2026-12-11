import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Card, FadeIn, IconButton, ProgressBar, Row, Screen, ScreenHeader, SectionTitle, StatTile, Txt } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { goalLabel } from '@/data/programs';
import { usePalette } from '@/hooks/use-palette';
import { PLAN_LABEL } from '@/lib/plan';
import { useStore } from '@/store/store';
import { currentWeight, totalPoints, workoutStreak } from '@/store/stats';

export default function ProfileScreen() {
  const { state } = useStore();
  const p = usePalette();
  const { profile, logs, subscription } = state;
  const weight = currentWeight(state);
  const start = profile.currentWeightKg;
  const target = profile.dreamWeightKg;
  const progress =
    start != null && target != null && weight != null && start !== target ? (start - weight) / (start - target) : 0;

  return (
    <Screen tabs>
      <ScreenHeader title="Profile" right={<IconButton name="settings-outline" plain label="Settings" onPress={() => router.push('/settings')} />} />

      <FadeIn style={{ alignItems: 'center' }}>
        <View style={[styles.avatar, { borderColor: p.accent, shadowColor: p.accent }]}>
          {profile.avatarUri ? (
            <Image source={{ uri: profile.avatarUri }} style={styles.avatarImg} />
          ) : (
            <Txt variant="display" color="accent">
              {(profile.name || 'U').trim().charAt(0).toUpperCase()}
            </Txt>
          )}
        </View>
        <Txt variant="title" style={{ marginTop: Spacing.md }}>{profile.name || 'Your name'}</Txt>
        {profile.username ? <Txt variant="label" color="accent">{`@${profile.username}`}</Txt> : null}
        <Txt variant="label" color="secondary">{profile.level}</Txt>
      </FadeIn>

      <FadeIn delay={80}>
        <Row gap={Spacing.sm} style={{ marginTop: Spacing.xl }}>
          <StatTile icon="trophy" value={String(workoutStreak(logs))} label="Day Streak" />
          <StatTile icon="star" value={totalPoints(logs).toLocaleString()} label="Total Points" />
          <StatTile icon="stats-chart" value={String(logs.length)} label="Workouts" />
        </Row>
        <Card style={{ marginTop: Spacing.md, alignItems: 'center' }} onPress={() => router.push('/analytics')}>
          <Row gap={6}>
            <Txt variant="label">View Analytics</Txt>
            <Ionicons name="chevron-forward" size={14} color={p.text} />
          </Row>
        </Card>
      </FadeIn>

      <FadeIn delay={140}>
        <SectionTitle title="Your Goals" />
        <Card onPress={() => router.push('/goals')}>
          <Row>
            <Ionicons name="locate" size={26} color={p.accent} />
            <View style={{ flex: 1 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Txt variant="label">{profile.goal ? goalLabel(profile.goal) : 'Set a goal'}</Txt>
                <Row gap={4}>
                  <Txt variant="caption" color="secondary">Edit</Txt>
                  <Ionicons name="chevron-forward" size={12} color={p.textSecondary} />
                </Row>
              </Row>
              <Txt variant="caption" color="secondary">
                {target != null ? `Dream weight ${target} kg` : 'Add your dream weight'}
                {weight != null ? ` · now ${weight} kg` : ''}
              </Txt>
              <ProgressBar value={progress} style={{ marginTop: Spacing.sm }} />
            </View>
          </Row>
        </Card>
      </FadeIn>

      <FadeIn delay={180}>
        <Card style={{ marginTop: Spacing.md }} onPress={() => router.push('/subscription')}>
          <Row>
            <Ionicons name="diamond" size={24} color={p.gold} />
            <View style={{ flex: 1 }}>
              <Txt variant="caption" color="secondary">Current subscription</Txt>
              <Txt variant="label">{PLAN_LABEL[subscription.plan]}</Txt>
              {subscription.renewsAt ? (
                <Txt variant="caption" color="muted">Renews {new Date(subscription.renewsAt).toLocaleDateString()}</Txt>
              ) : null}
            </View>
            <Row gap={4}>
              <Txt variant="caption" color="secondary">Manage</Txt>
              <Ionicons name="chevron-forward" size={12} color={p.textSecondary} />
            </Row>
          </Row>
        </Card>
      </FadeIn>

      <FadeIn delay={220}>
        <SectionTitle title="Account Information" />
        <Card style={{ gap: Spacing.md }} onPress={() => router.push('/edit-profile')}>
          <InfoLine label="Name" value={profile.name || '—'} />
          <InfoLine label="Username" value={profile.username ? `@${profile.username}` : '—'} />
          <InfoLine label="Email" value={profile.email || '—'} />
          <InfoLine label="Account" value={profile.gender === 'female' ? "Women's" : "Men's"} />
          <InfoLine label="Height" value={profile.heightCm ? `${profile.heightCm} cm` : '—'} />
        </Card>
      </FadeIn>
    </Screen>
  );
}

function InfoLine({ label, value }: { label: string; value: string }) {
  return (
    <Row style={{ justifyContent: 'space-between' }}>
      <Txt variant="label" color="secondary">{label}</Txt>
      <Txt variant="label">{value}</Txt>
    </Row>
  );
}

const styles = StyleSheet.create({
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.7,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 0 },
    overflow: 'hidden',
  },
  avatarImg: { width: '100%', height: '100%' },
});
