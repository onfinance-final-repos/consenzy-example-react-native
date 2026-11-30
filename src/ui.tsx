// The app's small design system (../DESIGN.md): brand context, type scale, cards, buttons, pills, rows, sheet, toast.
// Nothing Consenzy-specific lives here.
import Ionicons from '@expo/vector-icons/Ionicons';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Animated,
  Modal,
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
import { CONTENT, DEMO_ORG, THEMES, neutral, reTypeOf, type BrandTheme, type Content, type IconName, type OrgInfo, type ReType } from './brand';

// ------------------------------------------------------------------ brand

export interface Brand {
  org: OrgInfo;
  reType: ReType;
  theme: BrandTheme;
  content: Content;
}

export function brandFor(org: OrgInfo): Brand {
  const reType = reTypeOf(org);
  return { org, reType, theme: THEMES[reType], content: CONTENT[reType] };
}

const BrandContext = createContext<Brand>(brandFor(DEMO_ORG));
export const BrandProvider = BrandContext.Provider;
export const useBrand = () => useContext(BrandContext);

// ------------------------------------------------------------------ text

type Variant = 'display' | 'title' | 'headline' | 'body' | 'label' | 'caption';
const TYPE: Record<Variant, TextStyle> = {
  display: { fontSize: 30, fontWeight: '700', letterSpacing: -0.5 },
  title: { fontSize: 22, fontWeight: '700', letterSpacing: -0.2 },
  headline: { fontSize: 17, fontWeight: '600' },
  body: { fontSize: 15, lineHeight: 21 },
  label: { fontSize: 13, fontWeight: '600' },
  caption: { fontSize: 12, lineHeight: 16 },
};

export function T({
  v = 'body',
  color = neutral.text,
  style,
  children,
  testID,
  lines,
  center,
  header,
}: {
  v?: Variant;
  color?: string;
  style?: StyleProp<TextStyle>;
  children: ReactNode;
  testID?: string;
  lines?: number;
  center?: boolean;
  header?: boolean;
}) {
  return (
    <Text
      testID={testID}
      numberOfLines={lines}
      accessibilityRole={header ? 'header' : undefined}
      style={[TYPE[v], { color }, center && { textAlign: 'center' }, style]}
    >
      {children}
    </Text>
  );
}

// ------------------------------------------------------------------ surfaces

export function Card({ children, style, tint, testID }: { children: ReactNode; style?: StyleProp<ViewStyle>; tint?: boolean; testID?: string }) {
  const { theme } = useBrand();
  return (
    <View testID={testID} style={[s.card, tint && { backgroundColor: theme.tint, borderColor: 'transparent' }, style]}>
      {children}
    </View>
  );
}

export function IconCircle({ icon, size = 40, bg, color }: { icon: IconName; size?: number; bg?: string; color?: string }) {
  const { theme } = useBrand();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg ?? theme.tint, alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={icon} size={Math.round(size * 0.5)} color={color ?? theme.primary} />
    </View>
  );
}

export function Avatar({ initials, size = 40, inverse }: { initials: string; size?: number; inverse?: boolean }) {
  const { theme } = useBrand();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: inverse ? theme.primary : theme.tint,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ color: inverse ? '#fff' : theme.primary, fontWeight: '700', fontSize: size * 0.38 }}>{initials}</Text>
    </View>
  );
}

export function Logo({ initials, size = 56 }: { initials: string; size?: number }) {
  const { theme } = useBrand();
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.29, backgroundColor: theme.primary, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: '#fff', fontWeight: '800', fontSize: size * 0.36, letterSpacing: 0.5 }}>{initials}</Text>
    </View>
  );
}

type Tone = 'neutral' | 'warning' | 'success' | 'danger' | 'brand';
export function Pill({ text, tone = 'neutral', testID }: { text: string; tone?: Tone; testID?: string }) {
  const { theme } = useBrand();
  const colors: Record<Tone, [string, string]> = {
    neutral: ['#EEF1F5', neutral.secondary],
    warning: [neutral.warningBg, neutral.warningText],
    success: [neutral.successBg, '#15803D'],
    danger: [neutral.dangerBg, '#B91C1C'],
    brand: [theme.tint, theme.primary],
  };
  const [bg, fg] = colors[tone];
  return (
    <View testID={testID} style={{ backgroundColor: bg, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, alignSelf: 'flex-start' }}>
      <Text style={{ color: fg, fontSize: 12, fontWeight: '600' }}>{text}</Text>
    </View>
  );
}

export function Chip({ text }: { text: string }) {
  return (
    <View style={{ borderWidth: 1, borderColor: neutral.hairline, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, marginRight: 6, marginBottom: 6 }}>
      <Text style={{ color: neutral.secondary, fontSize: 12 }}>{text}</Text>
    </View>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <View style={s.sectionTitle}>
      <T v="headline" header>
        {children}
      </T>
      {action}
    </View>
  );
}

// ------------------------------------------------------------------ controls

export function Button({
  label,
  onPress,
  variant = 'primary',
  busy,
  disabled,
  icon,
  testID,
  compact,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'text' | 'danger' | 'inverse';
  busy?: boolean;
  disabled?: boolean;
  icon?: IconName;
  testID?: string;
  compact?: boolean;
}) {
  const { theme } = useBrand();
  const off = disabled || busy;
  const bg = { primary: theme.primary, secondary: theme.tint, text: 'transparent', danger: neutral.danger, inverse: '#FFFFFF' }[variant];
  const fg = { primary: '#FFFFFF', secondary: theme.primary, text: theme.primary, danger: '#FFFFFF', inverse: theme.primary }[variant];
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!off, busy: !!busy }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [
        s.button,
        compact && { minHeight: 40, paddingHorizontal: 14 },
        variant === 'text' && { paddingHorizontal: 8 },
        { backgroundColor: bg, opacity: off ? 0.45 : pressed ? 0.85 : 1 },
      ]}
    >
      {busy ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {icon && <Ionicons name={icon} size={18} color={fg} />}
          <Text style={{ color: fg, fontSize: 15, fontWeight: '600' }}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function ListRow({
  icon,
  leading,
  title,
  subtitle,
  badge,
  right,
  onPress,
  testID,
  danger,
  last,
}: {
  icon?: IconName;
  leading?: ReactNode;
  title: string;
  subtitle?: string;
  /** Shown under the subtitle (e.g. a pill). */
  badge?: ReactNode;
  right?: ReactNode;
  onPress?: () => void;
  testID?: string;
  danger?: boolean;
  last?: boolean;
}) {
  const body = (
    <View style={[s.row, !last && s.rowDivider]}>
      {leading ?? (icon && <IconCircle icon={icon} size={36} bg={danger ? neutral.dangerBg : undefined} color={danger ? neutral.danger : undefined} />)}
      <View style={{ flex: 1, marginLeft: icon || leading ? 12 : 0, marginRight: 8 }}>
        <T v="body" color={danger ? neutral.danger : neutral.text} style={{ fontWeight: '500' }}>
          {title}
        </T>
        {subtitle ? <T v="caption" color={neutral.secondary}>{subtitle}</T> : null}
        {badge ? <View style={{ marginTop: 6 }}>{badge}</View> : null}
      </View>
      {right ?? (onPress ? <Ionicons name="chevron-forward" size={18} color="#94A3B8" /> : null)}
    </View>
  );
  return onPress ? (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={title} onPress={onPress} style={({ pressed }) => pressed && { opacity: 0.6 }}>
      {body}
    </Pressable>
  ) : (
    <View testID={testID}>{body}</View>
  );
}

export function Segmented<V extends string>({
  options,
  value,
  onChange,
  testIDPrefix,
}: {
  options: { value: V; label: string }[];
  value: V;
  onChange: (v: V) => void;
  testIDPrefix: string;
}) {
  const { theme } = useBrand();
  return (
    <View style={s.segmented} accessibilityRole="tablist">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            testID={`${testIDPrefix}-${o.value}`}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.value)}
            style={[s.segment, on && { backgroundColor: '#FFFFFF', shadowOpacity: 0.08 }]}
          >
            <Text style={{ color: on ? theme.primary : neutral.secondary, fontWeight: '600', fontSize: 14 }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Field(props: TextInputProps & { label?: string; error?: string }) {
  const { label, error, style, accessibilityLabel, ...rest } = props;
  return (
    <View style={{ marginBottom: 14 }}>
      {label ? (
        <T v="label" color={neutral.secondary} style={{ marginBottom: 6 }}>
          {label}
        </T>
      ) : null}
      <TextInput
        accessibilityLabel={accessibilityLabel ?? label}
        placeholderTextColor="#94A3B8"
        style={[s.input, error ? { borderColor: neutral.danger } : null, style]}
        {...rest}
      />
      {error ? (
        <T v="caption" color={neutral.danger} style={{ marginTop: 4 }}>
          {error}
        </T>
      ) : null}
    </View>
  );
}

export function ErrorText({ children, testID }: { children: ReactNode; testID?: string }) {
  return (
    <View testID={testID} accessibilityRole="alert" style={{ flexDirection: 'row', gap: 8, backgroundColor: neutral.dangerBg, borderRadius: 12, padding: 12, marginTop: 12 }}>
      <Ionicons name="alert-circle-outline" size={18} color="#B91C1C" />
      <T v="caption" color="#991B1B" style={{ flex: 1 }}>
        {children}
      </T>
    </View>
  );
}

// ------------------------------------------------------------------ sheet

export function Sheet({ visible, onClose, title, children, testID }: { visible: boolean; onClose: () => void; title: string; children: ReactNode; testID?: string }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={s.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} accessibilityLabel="Close" onPress={onClose} />
        <View testID={testID} style={s.sheet}>
          <View style={s.grabber} />
          <View style={s.sheetHeader}>
            <T v="headline" header style={{ flex: 1 }}>
              {title}
            </T>
            <Pressable accessibilityRole="button" accessibilityLabel="Close" hitSlop={12} onPress={onClose}>
              <Ionicons name="close" size={24} color={neutral.secondary} />
            </Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 32 }}>
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

// ------------------------------------------------------------------ toast

const ToastContext = createContext<(text: string) => void>(() => undefined);
export const useToast = () => useContext(ToastContext);

export function ToastHost({ children }: { children: ReactNode }) {
  const [text, setText] = useState<string | null>(null);
  const [opacity] = useState(() => new Animated.Value(0));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = useCallback(
    (t: string) => {
      setText(t);
      if (timer.current) clearTimeout(timer.current);
      Animated.timing(opacity, { toValue: 1, duration: 150, useNativeDriver: false }).start();
      timer.current = setTimeout(() => Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: false }).start(() => setText(null)), 2600);
    },
    [opacity],
  );
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      {text ? (
        <Animated.View pointerEvents="none" style={[s.toast, { opacity }]} testID="toast">
          <Text accessibilityLiveRegion="polite" style={{ color: '#fff', fontSize: 14, fontWeight: '500' }}>
            {text}
          </Text>
        </Animated.View>
      ) : null}
    </ToastContext.Provider>
  );
}

export const s = StyleSheet.create({
  card: {
    backgroundColor: neutral.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: neutral.hairline,
  },
  sectionTitle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 24, marginBottom: 10 },
  button: { minHeight: 48, borderRadius: 12, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, minHeight: 56 },
  rowDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: neutral.hairline },
  segmented: { flexDirection: 'row', backgroundColor: '#EEF1F5', borderRadius: 12, padding: 4 },
  segment: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 9, shadowColor: '#000', shadowOpacity: 0, shadowRadius: 3, shadowOffset: { width: 0, height: 1 } },
  input: {
    borderWidth: 1,
    borderColor: neutral.hairline,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: neutral.text,
    backgroundColor: '#FFFFFF',
  },
  backdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: neutral.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 8, maxHeight: '88%' },
  grabber: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: neutral.hairline, marginBottom: 8 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, marginBottom: 8 },
  toast: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 96,
    backgroundColor: '#0F172A',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
});
