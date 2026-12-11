import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import type { ComponentProps, ReactNode } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MaxContentWidth, Radius, Spacing, Type } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function tap() {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
}

/* ---------- Text ---------- */

type TxtProps = {
  children: ReactNode;
  variant?: keyof typeof Type;
  color?: 'primary' | 'secondary' | 'muted' | 'accent' | 'danger';
  align?: 'left' | 'center' | 'right';
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
};

export function Txt({ children, variant = 'body', color = 'primary', align, style, numberOfLines }: TxtProps) {
  const p = usePalette();
  const c = {
    primary: p.text,
    secondary: p.textSecondary,
    muted: p.textMuted,
    accent: p.accent,
    danger: p.danger,
  }[color];
  return (
    <Text numberOfLines={numberOfLines} style={[Type[variant], { color: c, textAlign: align }, style]}>
      {children}
    </Text>
  );
}

/* ---------- Layout ---------- */

type ScreenProps = {
  children: ReactNode;
  scroll?: boolean;
  /** Leave room for the floating tab bar. */
  tabs?: boolean;
  style?: StyleProp<ViewStyle>;
  header?: ReactNode;
  /** Pinned bar at the bottom, above the tab bar when there is one. */
  footer?: ReactNode;
};

export function Screen({ children, scroll = true, tabs = false, style, header, footer }: ScreenProps) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const pad = {
    paddingTop: insets.top + Spacing.md,
    paddingBottom: (tabs ? 96 : Spacing.xxxl) + insets.bottom + (footer ? 84 : 0),
    paddingHorizontal: Spacing.xl,
  };
  const inner = (
    <View style={[styles.content, style]}>
      {header}
      {children}
    </View>
  );
  return (
    <View style={[styles.flex, { backgroundColor: p.background }]}>
      {scroll ? (
        <ScrollView contentContainerStyle={pad} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {inner}
        </ScrollView>
      ) : (
        <View style={[styles.flex, pad]}>{inner}</View>
      )}
      {footer ? (
        <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: (tabs ? 92 : Spacing.lg) + insets.bottom, paddingHorizontal: Spacing.xl, alignItems: 'center' }}>
          <View style={{ width: '100%', maxWidth: MaxContentWidth }}>{footer}</View>
        </View>
      ) : null}
    </View>
  );
}

export function FadeIn({ children, delay = 0, style }: { children: ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <Animated.View entering={FadeInDown.duration(380).delay(delay)} style={style}>
      {children}
    </Animated.View>
  );
}

export function Row({ children, gap = Spacing.md, style }: { children: ReactNode; gap?: number; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

export function Card({
  children,
  style,
  onPress,
  raised,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  raised?: boolean;
}) {
  const p = usePalette();
  const base = [
    styles.card,
    { backgroundColor: raised ? p.cardRaised : p.card, borderColor: p.border },
    style,
  ];
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [base, pressed && styles.pressed]}>
      {children}
    </Pressable>
  );
}

/* ---------- Header ---------- */

export function ScreenHeader({
  title,
  back,
  right,
  subtitle,
}: {
  title: string;
  back?: boolean;
  right?: ReactNode;
  subtitle?: string;
}) {
  return (
    <View style={styles.header}>
      <Row gap={Spacing.sm} style={{ flex: 1 }}>
        {back && <IconButton name="arrow-back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} plain />}
        <View style={{ flex: 1 }}>
          <Txt variant={back ? 'heading' : 'title'} style={back ? { fontSize: 20 } : undefined}>
            {title}
          </Txt>
          {subtitle ? (
            <Txt variant="label" color="secondary">
              {subtitle}
            </Txt>
          ) : null}
        </View>
      </Row>
      {right}
    </View>
  );
}

/* ---------- Buttons ---------- */

type ButtonProps = {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'outline' | 'ghost' | 'danger';
  icon?: IconName;
  trailingIcon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  size?: 'md' | 'lg';
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  trailingIcon,
  disabled,
  loading,
  style,
  size = 'lg',
}: ButtonProps) {
  const p = usePalette();
  const fg = variant === 'primary' ? p.onAccent : variant === 'danger' ? p.danger : variant === 'ghost' ? p.accent : p.text;
  const bg = variant === 'primary' ? p.accent : 'transparent';
  const border = variant === 'outline' ? p.accent : variant === 'danger' ? p.danger : 'transparent';
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.button,
        size === 'md' && styles.buttonMd,
        { backgroundColor: bg, borderColor: border },
        variant === 'primary' && { shadowColor: p.accent, shadowOpacity: 0.5, shadowRadius: 16, shadowOffset: { width: 0, height: 0 } },
        (disabled || loading) && { opacity: 0.45 },
        pressed && styles.pressed,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon && <Ionicons name={icon} size={18} color={fg} />}
          <Text style={[Type.heading, { color: fg, fontSize: size === 'md' ? 14 : 16 }]}>{title}</Text>
          {trailingIcon && <Ionicons name={trailingIcon} size={16} color={fg} />}
        </>
      )}
    </Pressable>
  );
}

export function IconButton({
  name,
  onPress,
  plain,
  color,
  size = 22,
  label,
}: {
  name: IconName;
  onPress: () => void;
  plain?: boolean;
  color?: string;
  size?: number;
  label?: string;
}) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ?? name}
      hitSlop={10}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.iconBtn,
        !plain && { backgroundColor: p.card, borderColor: p.border, borderWidth: 1 },
        pressed && styles.pressed,
      ]}>
      <Ionicons name={name} size={size} color={color ?? p.text} />
    </Pressable>
  );
}

/* ---------- Segmented control (pill tabs) ---------- */

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  style,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  style?: StyleProp<ViewStyle>;
}) {
  const p = usePalette();
  return (
    <View style={[styles.segment, { backgroundColor: p.card, borderColor: p.border }, style]}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => {
              tap();
              onChange(o.value);
            }}
            style={[styles.segmentItem, active && { backgroundColor: p.accent }]}>
            <Text style={[Type.label, { color: active ? p.onAccent : p.textSecondary }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/* ---------- Stats ---------- */

export function StatTile({
  icon,
  value,
  label,
  style,
  onPress,
}: {
  icon: IconName;
  value: string;
  label: string;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
}) {
  const p = usePalette();
  return (
    <Card style={[styles.statTile, style]} onPress={onPress}>
      <Ionicons name={icon} size={20} color={p.accent} />
      <Txt variant="stat" align="center">
        {value}
      </Txt>
      <Txt variant="caption" color="secondary" align="center">
        {label}
      </Txt>
    </Card>
  );
}

export function SourceBadge({ source }: { source: 'manual' | 'apple-health' | null }) {
  const p = usePalette();
  if (!source) return null;
  const apple = source === 'apple-health';
  return (
    <View style={[styles.badge, { borderColor: apple ? p.success : p.border }]}>
      <Ionicons name={apple ? 'heart-circle' : 'create-outline'} size={10} color={apple ? p.success : p.textMuted} />
      <Text style={[Type.caption, { fontSize: 9, color: apple ? p.success : p.textMuted }]}>
        {apple ? 'Apple Health' : 'Manual'}
      </Text>
    </View>
  );
}

export function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <Row style={{ justifyContent: 'space-between', marginTop: Spacing.xl, marginBottom: Spacing.md }}>
      <Txt variant="heading">{title}</Txt>
      {action && onAction ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Txt variant="label" color="secondary">
            {action} →
          </Txt>
        </Pressable>
      ) : null}
    </Row>
  );
}

/* ---------- States ---------- */

export function EmptyState({
  icon,
  title,
  body,
  action,
  onAction,
}: {
  icon: IconName;
  title: string;
  body?: string;
  action?: string;
  onAction?: () => void;
}) {
  const p = usePalette();
  return (
    <View style={styles.empty}>
      <View style={[styles.emptyIcon, { backgroundColor: p.accentDim }]}>
        <Ionicons name={icon} size={26} color={p.accent} />
      </View>
      <Txt variant="heading" align="center">
        {title}
      </Txt>
      {body ? (
        <Txt variant="label" color="secondary" align="center">
          {body}
        </Txt>
      ) : null}
      {action && onAction ? <Button title={action} onPress={onAction} size="md" variant="outline" style={{ marginTop: Spacing.sm }} /> : null}
    </View>
  );
}

export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  const p = usePalette();
  return (
    <View style={[styles.center, { backgroundColor: p.background }]}>
      <ActivityIndicator color={p.accent} size="large" />
      <Txt variant="label" color="secondary" style={{ marginTop: Spacing.md }}>
        {label}
      </Txt>
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const p = usePalette();
  return (
    <View style={[styles.center, { backgroundColor: p.background, padding: Spacing.xxl }]}>
      <Ionicons name="alert-circle" size={36} color={p.danger} />
      <Txt variant="heading" align="center" style={{ marginTop: Spacing.md }}>
        Something went wrong
      </Txt>
      <Txt variant="label" color="secondary" align="center" style={{ marginTop: Spacing.xs }}>
        {message}
      </Txt>
      {onRetry ? <Button title="Try again" onPress={onRetry} style={{ marginTop: Spacing.xl, alignSelf: 'stretch' }} /> : null}
    </View>
  );
}

/* ---------- Inputs ---------- */

export function Field({
  label,
  icon,
  suffix,
  style,
  ...props
}: TextInputProps & { label?: string; icon?: IconName; suffix?: string }) {
  const p = usePalette();
  return (
    <View style={style as StyleProp<ViewStyle>}>
      {label ? (
        <Txt variant="label" color="secondary" style={{ marginBottom: Spacing.sm }}>
          {label}
        </Txt>
      ) : null}
      <View style={[styles.field, { backgroundColor: p.card, borderColor: p.border }]}>
        {icon && <Ionicons name={icon} size={18} color={p.textSecondary} />}
        <TextInput
          placeholderTextColor={p.textMuted}
          selectionColor={p.accent}
          style={[Type.body, styles.input, { color: p.text }]}
          {...props}
        />
        {suffix ? (
          <Txt variant="label" color="secondary">
            {suffix}
          </Txt>
        ) : null}
      </View>
    </View>
  );
}

export function Stepper({
  value,
  onChange,
  step = 1,
  min = 0,
  max = 9999,
  suffix,
  format = (v: number) => String(v),
  compact,
}: {
  value: number;
  onChange: (v: number) => void;
  step?: number;
  min?: number;
  max?: number;
  suffix?: string;
  format?: (v: number) => string;
  compact?: boolean;
}) {
  const p = usePalette();
  const btn = compact ? { width: 26, height: 26, borderRadius: 13 } : null;
  const set = (v: number) => onChange(Math.min(max, Math.max(min, Math.round(v * 100) / 100)));
  return (
    <Row gap={compact ? 4 : Spacing.sm}>
      <Pressable onPress={() => { tap(); set(value - step); }} style={[styles.stepBtn, btn, { borderColor: p.border, backgroundColor: p.cardRaised }]} hitSlop={6}>
        <Ionicons name="remove" size={16} color={p.text} />
      </Pressable>
      <Txt variant={compact ? 'label' : 'heading'} style={{ minWidth: compact ? 34 : 52, textAlign: 'center' }}>
        {format(value)}
        {suffix ? <Txt variant="caption" color="secondary">{` ${suffix}`}</Txt> : null}
      </Txt>
      <Pressable onPress={() => { tap(); set(value + step); }} style={[styles.stepBtn, btn, { borderColor: p.border, backgroundColor: p.cardRaised }]} hitSlop={6}>
        <Ionicons name="add" size={16} color={p.text} />
      </Pressable>
    </Row>
  );
}

export function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      onPress={() => {
        tap();
        onChange(!value);
      }}
      style={[styles.toggle, { backgroundColor: value ? p.accent : p.border }]}>
      <View style={[styles.knob, { alignSelf: value ? 'flex-end' : 'flex-start' }]} />
    </Pressable>
  );
}

export function ProgressBar({ value, style }: { value: number; style?: StyleProp<ViewStyle> }) {
  const p = usePalette();
  return (
    <View style={[styles.bar, { backgroundColor: p.border }, style]}>
      <View style={[styles.barFill, { width: `${Math.round(Math.min(1, Math.max(0, value)) * 100)}%`, backgroundColor: p.accent }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  card: { borderRadius: Radius.lg, borderWidth: 1, padding: Spacing.lg },
  pressed: { opacity: 0.75, transform: [{ scale: 0.98 }] },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.xl, minHeight: 40 },
  button: {
    height: 54,
    borderRadius: Radius.pill,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.xl,
  },
  buttonMd: { height: 42 },
  iconBtn: { width: 40, height: 40, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center' },
  segment: { flexDirection: 'row', borderRadius: Radius.pill, borderWidth: 1, padding: 4 },
  segmentItem: { flex: 1, paddingVertical: 8, borderRadius: Radius.pill, alignItems: 'center' },
  statTile: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: Spacing.md, paddingHorizontal: Spacing.sm },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    borderWidth: 1,
    borderRadius: Radius.pill,
    paddingHorizontal: 6,
    paddingVertical: 2,
    alignSelf: 'flex-start',
  },
  empty: { alignItems: 'center', gap: Spacing.sm, paddingVertical: Spacing.xxl, paddingHorizontal: Spacing.lg },
  emptyIcon: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.xs },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.lg,
    height: 52,
  },
  input: { flex: 1, height: '100%', outlineStyle: 'none' } as never,
  stepBtn: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  toggle: { width: 48, height: 28, borderRadius: 14, padding: 3 },
  knob: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#fff' },
  bar: { height: 6, borderRadius: 3, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 3 },
});
