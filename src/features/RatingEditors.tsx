import { Pressable, Text, View } from 'react-native';
import { colors } from '../theme';
import { Muted } from '../ui';
import { ChecklistDomain, ChecklistMark, CHECKLIST_MARK_KEY, NURSERY_RATING_KEY, RatedDomain } from '../lib/types';

const Pill = ({ label, on, onPress, w = 34 }: { label: string; on: boolean; onPress: () => void; w?: number }) => (
  <Pressable onPress={onPress} hitSlop={4}
    style={{ width: w, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', borderWidth: 1,
      backgroundColor: on ? colors.green : '#fff', borderColor: on ? colors.green : colors.border }}>
    <Text style={{ color: on ? '#fff' : colors.muted, fontWeight: '700', fontSize: 13 }}>{label}</Text>
  </Pressable>
);
const Head = ({ t }: { t: string }) => (
  <View style={{ backgroundColor: colors.green, paddingHorizontal: 12, paddingVertical: 8 }}>
    <Text style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>{t.toUpperCase()}</Text>
  </View>
);
const Box = ({ children }: { children: any }) => (
  <View style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 10, overflow: 'hidden', backgroundColor: '#fff' }}>{children}</View>
);
const ItemRow = ({ label, children, last }: { label: string; children: any; last: boolean }) => (
  <View style={{ padding: 10, gap: 8, borderBottomWidth: last ? 0 : 1, borderColor: colors.border }}>
    <Text style={{ fontSize: 14 }}>{label}</Text>
    <View style={{ flexDirection: 'row', gap: 8 }}>{children}</View>
  </View>
);

/** Affective Domain / Psychomotor Skills — 5-4-3-2-1 per trait. */
export function RatingTable({ title, labels, values, onChange }: {
  title: string; labels: readonly string[]; values: Record<string, number>; onChange: (label: string, v: number) => void;
}) {
  return (
    <Box>
      <Head t={title} />
      {labels.map((l, i) => (
        <ItemRow key={l} label={l} last={i === labels.length - 1}>
          {[5, 4, 3, 2, 1].map((n) => <Pill key={n} label={String(n)} on={(values[l] ?? 3) === n} onPress={() => onChange(l, n)} />)}
        </ItemRow>
      ))}
      <View style={{ backgroundColor: '#f7f7f7', padding: 8 }}>
        <Muted style={{ fontSize: 11 }}>5 = Excellent · 4 = High · 3 = Acceptable · 2 = Minimal · 1 = No regard</Muted>
      </View>
    </Box>
  );
}

/** Preschool E / S / N checklist, grouped by domain. */
export function ChecklistEditor({ domains, onChange }: { domains: ChecklistDomain[]; onChange: (d: ChecklistDomain[]) => void }) {
  const set = (di: number, ii: number, mark: ChecklistMark) =>
    onChange(domains.map((d, i) => (i !== di ? d : { ...d, items: d.items.map((it, j) => (j === ii ? { ...it, mark } : it)) })));
  return (
    <View style={{ gap: 12 }}>
      {domains.map((d, di) => (
        <Box key={d.title}>
          <Head t={d.title} />
          {d.items.map((it, ii) => (
            <ItemRow key={it.label} label={it.label} last={ii === d.items.length - 1}>
              {(['E', 'S', 'N'] as ChecklistMark[]).map((m) => <Pill key={m} label={m} on={it.mark === m} onPress={() => set(di, ii, m)} />)}
            </ItemRow>
          ))}
        </Box>
      ))}
      <Muted style={{ fontSize: 12 }}>{Object.entries(CHECKLIST_MARK_KEY).map(([k, v]) => `${k} = ${v}`).join('   ·   ')}</Muted>
    </View>
  );
}

/** Nursery 4-3-2-1 rated domains. */
export function RatedDomainEditor({ domains, onChange }: { domains: RatedDomain[]; onChange: (d: RatedDomain[]) => void }) {
  const set = (di: number, ii: number, rating: number) =>
    onChange(domains.map((d, i) => (i !== di ? d : { ...d, items: d.items.map((it, j) => (j === ii ? { ...it, rating } : it)) })));
  return (
    <View style={{ gap: 12 }}>
      {domains.map((d, di) => (
        <Box key={d.title}>
          <Head t={d.title} />
          {d.items.map((it, ii) => (
            <ItemRow key={it.label} label={it.label} last={ii === d.items.length - 1}>
              {[4, 3, 2, 1].map((n) => <Pill key={n} label={String(n)} on={it.rating === n} onPress={() => set(di, ii, n)} />)}
            </ItemRow>
          ))}
        </Box>
      ))}
      <Muted style={{ fontSize: 12 }}>{NURSERY_RATING_KEY.join('   ·   ')}</Muted>
    </View>
  );
}
