import { useEffect, useState } from 'react';
import { Text, View, StyleSheet, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';

type Kind = 'success' | 'error' | 'warning' | 'info';
type Listener = (t: { id: number; kind: Kind; msg: string } | null) => void;
let listener: Listener | null = null;
let seq = 0;

const show = (kind: Kind, msg: string) => listener?.({ id: ++seq, kind, msg });
/** sonner-style imperative toasts: toast.success('Saved') */
export const toast = {
  success: (m: string) => show('success', m),
  error: (m: string) => show('error', m),
  warning: (m: string) => show('warning', m),
  info: (m: string) => show('info', m),
};

const bg: Record<Kind, string> = { success: '#065f46', error: '#991b1b', warning: '#92400e', info: '#1f2937' };

export function ToastHost() {
  const [t, setT] = useState<{ id: number; kind: Kind; msg: string } | null>(null);
  const insets = useSafeAreaInsets();
  useEffect(() => { listener = setT; return () => { listener = null; }; }, []);
  useEffect(() => {
    if (!t) return;
    const h = setTimeout(() => setT((c) => (c?.id === t.id ? null : c)), t.kind === 'warning' ? 6000 : 3500);
    return () => clearTimeout(h);
  }, [t]);
  if (!t) return null;
  return (
    <View pointerEvents="none" style={[s.wrap, { top: insets.top + (Platform.OS === 'android' ? 8 : 4) }]}>
      <View style={[s.box, { backgroundColor: bg[t.kind] }]}>
        <Text style={s.txt}>{t.msg}</Text>
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  wrap: { position: 'absolute', left: 12, right: 12, zIndex: 9999, alignItems: 'center' },
  box: { borderRadius: 12, paddingVertical: 12, paddingHorizontal: 16, maxWidth: 520, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 8, elevation: 8 },
  txt: { color: '#fff', fontSize: 14, fontWeight: '500' },
});
export { colors };
