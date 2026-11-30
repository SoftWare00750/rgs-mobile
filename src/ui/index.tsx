import { ReactNode, useState } from 'react';
import {
  ActivityIndicator, FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, RefreshControl,
  ScrollView, StyleProp, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle, Image,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius } from '../theme';
import { pickImage } from '../lib/image';
import { toast } from './toast';
import { TextStyle } from 'react-native';

export { toast };
export type IconName = keyof typeof Feather.glyphMap;
export const Icon = ({ name, size = 18, color = colors.fg }: { name: IconName; size?: number; color?: string }) =>
  <Feather name={name} size={size} color={color} />;

// ── Text ────────────────────────────────────────────────────────────────────
export const H1 = ({ children }: { children: ReactNode }) => <Text style={st.h1}>{children}</Text>;
export const Muted = ({ children, style }: { children: ReactNode; style?: StyleProp<any> }) => <Text style={[st.muted, style]}>{children}</Text>;

// ── Screen ──────────────────────────────────────────────────────────────────
export function Screen({ children, onRefresh, refreshing = false, padded = true, bottomExtra = 0 }: {
  children: ReactNode; onRefresh?: () => void; refreshing?: boolean; padded?: boolean; bottomExtra?: number;
}) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: padded ? 16 : 0, paddingBottom: 32 + bottomExtra + insets.bottom, gap: 14 }}
        refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} /> : undefined}
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function PageHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <View style={{ flex: 1 }}>
        <H1>{title}</H1>
        {subtitle ? <Muted>{subtitle}</Muted> : null}
      </View>
      {right}
    </View>
  );
}

// ── Card ────────────────────────────────────────────────────────────────────
export const Card = ({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) => {
  const C: any = onPress ? Pressable : View;
  return <C onPress={onPress} style={[st.card, style]}>{children}</C>;
};
export const CardTitle = ({ children }: { children: ReactNode }) => <Text style={st.cardTitle}>{children}</Text>;

export function StatCard({ label, value, sub, icon, tint = '#2563eb', onPress }: {
  label: string; value: string | number; sub?: string; icon: IconName; tint?: string; onPress?: () => void;
}) {
  return (
    <Card onPress={onPress} style={{ flexBasis: '47%', flexGrow: 1 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Muted>{label}</Muted>
        <View style={{ backgroundColor: tint + '1a', padding: 6, borderRadius: 8 }}><Icon name={icon} size={16} color={tint} /></View>
      </View>
      <Text style={{ fontSize: 28, fontWeight: '800', marginTop: 6, color: colors.fg }}>{value}</Text>
      {sub ? <Muted style={{ fontSize: 12 }}>{sub}</Muted> : null}
    </Card>
  );
}

// ── Button ──────────────────────────────────────────────────────────────────
type BV = 'primary' | 'outline' | 'ghost' | 'danger' | 'secondary';
export function Button({ title, onPress, variant = 'primary', loading, disabled, icon, small, style, full, textStyle }: {
  title?: string; onPress?: () => void; variant?: BV; loading?: boolean; disabled?: boolean;
  icon?: IconName; small?: boolean; style?: StyleProp<ViewStyle>; full?: boolean; textStyle?: StyleProp<TextStyle>;
}) {
  const v = {
    primary: { bg: colors.primary, fg: colors.primaryFg, bd: colors.primary },
    secondary: { bg: '#f0f0f0', fg: colors.fg, bd: '#f0f0f0' },
    outline: { bg: '#fff', fg: colors.fg, bd: colors.border },
    ghost: { bg: 'transparent', fg: colors.fg, bd: 'transparent' },
    danger: { bg: colors.danger, fg: '#fff', bd: colors.danger },
  }[variant];
  const off = disabled || loading;
  return (
    <Pressable
      onPress={off ? undefined : onPress}
      style={({ pressed }) => [{
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
        height: small ? 36 : 46, paddingHorizontal: small ? 12 : 16, borderRadius: radius,
        backgroundColor: v.bg, borderWidth: 1, borderColor: v.bd, opacity: off ? 0.5 : pressed ? 0.85 : 1,
        alignSelf: full ? 'stretch' : 'flex-start',
      }, style]}
    >
      {loading ? <ActivityIndicator size="small" color={v.fg} /> : icon ? <Icon name={icon} size={small ? 14 : 16} color={v.fg} /> : null}
      {title ? <Text style={[{ color: v.fg, fontWeight: '600', fontSize: small ? 13 : 15 }, textStyle]}>{title}</Text> : null}
    </Pressable>
  );
}
export const IconButton = ({ icon, onPress, color = colors.fg, danger }: { icon: IconName; onPress: () => void; color?: string; danger?: boolean }) => (
  <Pressable onPress={onPress} hitSlop={8} style={{ padding: 8 }}><Icon name={icon} size={18} color={danger ? colors.danger : color} /></Pressable>
);

// ── Inputs ──────────────────────────────────────────────────────────────────
export function Field({ label, children, hint, required }: { label?: string; children?: ReactNode; hint?: string; required?: boolean }) {
  return (
    <View style={{ gap: 6 }}>
      {label ? <Text style={st.label}>{label}{required ? ' *' : ''}</Text> : null}
      {children}
      {hint ? <Muted style={{ fontSize: 12 }}>{hint}</Muted> : null}
    </View>
  );
}

export function Input({ label, hint, required, secure, style, ...p }: TextInputProps & { label?: string; hint?: string; required?: boolean; secure?: boolean }) {
  const [show, setShow] = useState(false);
  return (
    <Field label={label} hint={hint} required={required}>
      <View>
        <TextInput
          placeholderTextColor="#a3a3a3"
          {...p}
          secureTextEntry={secure && !show}
          style={[st.input, secure && { paddingRight: 44 }, p.multiline && { height: 96, textAlignVertical: 'top', paddingTop: 12 }, style]}
        />
        {secure ? (
          <Pressable onPress={() => setShow((s) => !s)} style={{ position: 'absolute', right: 12, top: 13 }} hitSlop={8}>
            <Icon name={show ? 'eye-off' : 'eye'} size={18} color={colors.muted} />
          </Pressable>
        ) : null}
      </View>
    </Field>
  );
}

/** Numeric input that reports a string (so the form can clamp). */
export const NumInput = (p: Omit<TextInputProps, 'keyboardType'> & { label?: string; hint?: string }) =>
  <Input {...p} keyboardType="decimal-pad" />;

// ── Select (modal picker) ───────────────────────────────────────────────────
export interface Opt { label: string; value: string }
export function Select({ label, value, options, onChange, placeholder = 'Select…', required, disabled }: {
  label?: string; value: string; options: Opt[]; onChange: (v: string) => void; placeholder?: string; required?: boolean; disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const cur = options.find((o) => o.value === value);
  return (
    <Field label={label} required={required}>
      <Pressable onPress={() => !disabled && setOpen(true)} style={[st.input, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', opacity: disabled ? 0.5 : 1 }]}>
        <Text numberOfLines={1} style={{ color: cur ? colors.fg : '#a3a3a3', flex: 1, fontSize: 15 }}>{cur?.label ?? placeholder}</Text>
        <Icon name="chevron-down" size={16} color={colors.muted} />
      </Pressable>
      <Sheet visible={open} onClose={() => setOpen(false)} title={label || 'Select'}>
        <FlatList
          data={options}
          keyExtractor={(o) => o.value}
          scrollEnabled={false}
          ListEmptyComponent={<Muted>No options available.</Muted>}
          renderItem={({ item }) => (
            <Pressable onPress={() => { onChange(item.value); setOpen(false); }}
              style={{ paddingVertical: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border }}>
              <Text style={{ fontSize: 15, fontWeight: item.value === value ? '700' : '400', flex: 1 }}>{item.label}</Text>
              {item.value === value ? <Icon name="check" size={16} /> : null}
            </Pressable>
          )}
        />
      </Sheet>
    </Field>
  );
}

export function Segmented({ value, options, onChange }: { value: string; options: Opt[]; onChange: (v: string) => void }) {
  return (
    <View style={{ flexDirection: 'row', backgroundColor: '#ececec', borderRadius: radius, padding: 3 }}>
      {options.map((o) => (
        <Pressable key={o.value} onPress={() => onChange(o.value)}
          style={{ flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 8, backgroundColor: o.value === value ? '#fff' : 'transparent' }}>
          <Text style={{ fontSize: 13, fontWeight: o.value === value ? '700' : '500', color: o.value === value ? colors.fg : colors.muted }}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

// ── Sheet / dialogs ─────────────────────────────────────────────────────────
export function Sheet({ visible, onClose, title, subtitle, children, footer, full }: {
  visible: boolean; onClose: () => void; title: string; subtitle?: string; children: ReactNode; footer?: ReactNode; full?: boolean;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' }} onPress={onClose} />
        <View style={{ backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: full ? '94%' : '85%', height: full ? '94%' : undefined, paddingBottom: insets.bottom }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', padding: 16, paddingBottom: 8 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 18, fontWeight: '700' }}>{title}</Text>
              {subtitle ? <Muted>{subtitle}</Muted> : null}
            </View>
            <IconButton icon="x" onPress={onClose} />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingTop: 8, gap: 14 }}>{children}</ScrollView>
          {footer ? <View style={{ padding: 16, paddingTop: 8, flexDirection: 'row', gap: 10, justifyContent: 'flex-end', borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border }}>{footer}</View> : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function Confirm({ visible, title, message, confirmLabel = 'Delete', danger = true, loading, onConfirm, onCancel }: {
  visible: boolean; title: string; message: string; confirmLabel?: string; danger?: boolean; loading?: boolean; onConfirm: () => void; onCancel: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <View style={{ backgroundColor: '#fff', borderRadius: 16, padding: 20, width: '100%', maxWidth: 400, gap: 10 }}>
          <Text style={{ fontSize: 18, fontWeight: '700' }}>{title}</Text>
          <Muted>{message}</Muted>
          <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
            <Button title="Cancel" variant="outline" onPress={onCancel} />
            <Button title={confirmLabel} variant={danger ? 'danger' : 'primary'} loading={loading} onPress={onConfirm} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

// ── Misc ────────────────────────────────────────────────────────────────────
export function Badge({ text, tone = 'gray' }: { text: string; tone?: 'gray' | 'green' | 'blue' | 'violet' | 'amber' | 'red' | 'slate' }) {
  const m = { gray: ['#f0f0f0', '#525252'], green: ['#d1fae5', '#065f46'], blue: ['#dbeafe', '#1e40af'], violet: ['#ede9fe', '#5b21b6'], amber: ['#fef3c7', '#92400e'], red: ['#fee2e2', '#991b1b'], slate: ['#e2e8f0', '#0f172a'] }[tone];
  return <View style={{ backgroundColor: m[0], paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, alignSelf: 'flex-start' }}><Text style={{ color: m[1], fontSize: 11, fontWeight: '700' }}>{text}</Text></View>;
}
export const roleTone = (r?: string) => (r === 'admin' ? 'slate' : r === 'teacher' ? 'blue' : r === 'parent' ? 'violet' : r === 'central_admin' ? 'amber' : 'gray') as any;

export function EmptyState({ icon, title, description, action }: { icon: IconName; title: string; description?: string; action?: ReactNode }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 36, gap: 8 }}>
      <View style={{ backgroundColor: '#ececec', padding: 14, borderRadius: 999 }}><Icon name={icon} size={24} color={colors.muted} /></View>
      <Text style={{ fontSize: 16, fontWeight: '700' }}>{title}</Text>
      {description ? <Muted style={{ textAlign: 'center', maxWidth: 280 }}>{description}</Muted> : null}
      {action}
    </View>
  );
}
export const Loading = () => <View style={{ padding: 40, alignItems: 'center' }}><ActivityIndicator /></View>;

export const Row = ({ children, onPress, last }: { children: ReactNode; onPress?: () => void; last?: boolean }) => {
  const C: any = onPress ? Pressable : View;
  return <C onPress={onPress} style={[{ paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border }]}>{children}</C>;
};

export function KV({ k, v, bold }: { k: string; v: ReactNode; bold?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4, gap: 12 }}>
      <Muted>{k}</Muted>
      <Text style={{ fontWeight: bold ? '800' : '600', flexShrink: 1, textAlign: 'right' }}>{v as any}</Text>
    </View>
  );
}

/** Image/signature/logo picker with preview. */
export function ImageField({ label, value, onChange, hint, round, png, size = 320, camera }: {
  label: string; value?: string; onChange: (v: string) => void; hint?: string; round?: boolean; png?: boolean; size?: number; camera?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const pick = async () => {
    setBusy(true);
    try { const v = await pickImage({ maxSize: size, png, camera }); if (v) onChange(v); }
    catch (e: any) { toast.error(e.message || 'Could not load image'); }
    finally { setBusy(false); }
  };
  return (
    <Field label={label} hint={hint}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 72, height: 72, borderRadius: round ? 36 : 10, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fafafa', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          {value ? <Image source={{ uri: value }} style={{ width: '100%', height: '100%' }} resizeMode="contain" /> : <Icon name="image" color={colors.muted} size={22} />}
        </View>
        <View style={{ gap: 6 }}>
          <Button small variant="outline" icon="upload" title={value ? 'Change' : 'Upload'} onPress={pick} loading={busy} />
          {value ? <Button small variant="ghost" title="Remove" onPress={() => onChange('')} /> : null}
        </View>
      </View>
    </Field>
  );
}

const st = StyleSheet.create({
  h1: { fontSize: 26, fontWeight: '800', color: colors.fg, letterSpacing: -0.5 },
  muted: { color: colors.muted, fontSize: 14 },
  card: { backgroundColor: colors.card, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: colors.border, gap: 4 },
  cardTitle: { fontSize: 16, fontWeight: '700', marginBottom: 4 },
  label: { fontSize: 13, fontWeight: '600', color: colors.fg },
  input: { height: 46, borderWidth: 1, borderColor: colors.border, borderRadius: radius, paddingHorizontal: 12, backgroundColor: '#fff', fontSize: 15, color: colors.fg, justifyContent: 'center' },
});
