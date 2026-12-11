/**
 * Bills.
 *  - admin  : create / edit / publish / unpublish / delete bills per class.
 *  - teacher: read-only list of published bills for the classes assigned to them.
 *  - parent : read-only list of published bills for their wards' classes.
 * The backend scopes every response by role, so all three share one screen.
 */
import { useCallback, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import {
  Badge, Button, Card, Confirm, EmptyState, Icon, IconButton, Input, KV, Loading, Muted,
  NumInput, PageHeader, Screen, Segmented, Select, Sheet, toast,
} from '../ui';
import { billsService } from '../services/bills';
import { classesService } from '../services/classes';
import { sessionsService } from '../services/sessions';
import { Bill, BillItem, Class, Term } from '../lib/types';
import { errMsg, naira } from '../lib/utils';
import { colors } from '../theme';

type Mode = 'admin' | 'teacher' | 'parent';

const TERMS: Term[] = ['First', 'Second', 'Third'];

/** "2026-01-05" → "5 Jan 2026" without timezone drift (date-only strings parse as UTC). */
const fmtDay = (ymd?: string): string => {
  if (!ymd) return '—';
  const [y, m, d] = ymd.slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return ymd;
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
};
const fmtStamp = (iso?: string): string =>
  iso ? new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '—';

const isValidYmd = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
const period = (b: Bill) => [b.term ? `${b.term} term` : null, b.session].filter(Boolean).join(' · ');

interface ItemRow { name: string; amount: string }
interface FormState { title: string; description: string; term: Term | ''; session: string; dueDate: string; paymentInstructions: string }
const emptyForm = (session = ''): FormState => ({ title: '', description: '', term: '', session, dueDate: '', paymentInstructions: '' });
const emptyItems = (): ItemRow[] => [{ name: 'Tuition', amount: '' }];

export function BillsScreen({ mode }: { mode: Mode }) {
  const isAdmin = mode === 'admin';
  const [loading, setLoading] = useState(true);
  const [bills, setBills] = useState<Bill[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [activeSession, setActiveSession] = useState('');

  // filters
  const [status, setStatus] = useState('all');
  const [classFilter, setClassFilter] = useState('');
  const [wardFilter, setWardFilter] = useState('');

  // detail / form / confirmations
  const [viewing, setViewing] = useState<Bill | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Bill | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [items, setItems] = useState<ItemRow[]>(emptyItems());
  const [classIds, setClassIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [del, setDel] = useState<Bill | null>(null);
  const [toggle, setToggle] = useState<Bill | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    // Load independently: a failed bills request must not hide the classes,
    // otherwise the "New" button is disabled for no visible reason.
    await Promise.all([
      billsService.getAll().then(setBills).catch((e) => toast.error(errMsg(e, 'Failed to load bills'))),
      isAdmin ? classesService.getAll().then(setClasses).catch((e) => toast.error(errMsg(e, 'Failed to load classes'))) : null,
      isAdmin ? sessionsService.getActive().then((s) => setActiveSession(s?.year ?? '')).catch(() => {}) : null,
    ]);
    setLoading(false);
  }, [isAdmin]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const total = useMemo(() => items.reduce((s, it) => s + (Number(it.amount) || 0), 0), [items]);

  // Teacher: the API already limits classes to the teacher's own. Parent: wards that have a bill.
  const myClassNames = useMemo(() => [...new Set(bills.flatMap((b) => b.classes))].sort(), [bills]);
  const wards = useMemo(() => {
    const m = new Map<string, string>();
    bills.forEach((b) => b.wards?.forEach((w) => m.set(w.id, w.name)));
    return [...m.entries()].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label));
  }, [bills]);

  const shown = bills.filter((b) => {
    if (isAdmin) {
      if (status === 'published' && !b.published) return false;
      if (status === 'draft' && b.published) return false;
      return !classFilter || b.classes.includes(classFilter);
    }
    if (mode === 'teacher') return !classFilter || b.classes.includes(classFilter);
    return !wardFilter || !!b.wards?.some((w) => w.id === wardFilter);
  });

  // ── admin form ────────────────────────────────────────────────────────────
  const reset = () => { setEditing(null); setForm(emptyForm(activeSession)); setItems(emptyItems()); setClassIds([]); };
  const openNew = () => { reset(); setOpen(true); };
  const openEdit = (b: Bill) => {
    setEditing(b);
    setForm({ title: b.title, description: b.description ?? '', term: b.term ?? '', session: b.session ?? '', dueDate: b.dueDate ?? '', paymentInstructions: b.paymentInstructions ?? '' });
    setItems(b.items.map((it) => ({ name: it.name, amount: String(it.amount) })));
    setClassIds(classes.filter((c) => b.classes.includes(c.name)).map((c) => c.$id)); // bills store names, the form uses ids
    setViewing(null);
    setOpen(true);
  };
  const toggleClass = (id: string) => setClassIds((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const setItem = (i: number, patch: Partial<ItemRow>) => setItems((p) => p.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));

  const validate = (): BillItem[] | null => {
    if (!form.title.trim()) { toast.error('Enter a title for the bill'); return null; }
    if (!classIds.length) { toast.error('Select at least one class'); return null; }
    if (form.dueDate.trim() && !isValidYmd(form.dueDate.trim())) { toast.error('Due date must look like 2026-01-31'); return null; }
    const out: BillItem[] = [];
    for (const [i, it] of items.entries()) {
      const name = it.name.trim(); const has = it.amount.trim() !== '';
      if (!name && !has) continue; // ignore blank rows
      const amount = Number(it.amount);
      if (!name) { toast.error(`Item ${i + 1} needs a name`); return null; }
      if (!has || !Number.isFinite(amount) || amount < 0) { toast.error(`Enter an amount for "${name}"`); return null; }
      out.push({ name, amount });
    }
    if (!out.length) { toast.error('Add at least one bill item'); return null; }
    return out;
  };

  const save = async (publish: boolean) => {
    const cleaned = validate(); if (!cleaned) return;
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(), description: form.description.trim(), term: form.term, session: form.session.trim(),
        dueDate: form.dueDate.trim(), paymentInstructions: form.paymentInstructions.trim(), items: cleaned, classIds,
      };
      if (editing) {
        await billsService.update(editing.$id, publish ? { ...payload, published: true } : payload);
        toast.success(publish ? 'Bill saved and published' : 'Bill saved');
      } else {
        await billsService.create({ ...payload, published: publish });
        toast.success(publish ? 'Bill published' : 'Bill saved as draft');
      }
      setOpen(false); reset(); load();
    } catch (e) { toast.error(errMsg(e, 'Failed to save bill')); }
    finally { setSaving(false); }
  };

  const doToggle = async () => {
    if (!toggle) return;
    setBusy(true);
    try {
      await billsService.setPublished(toggle.$id, !toggle.published);
      toast.success(toggle.published ? 'Bill unpublished' : 'Bill published');
      setToggle(null); load();
    } catch (e) { toast.error(errMsg(e, 'Action failed')); }
    finally { setBusy(false); }
  };
  const doDelete = async () => {
    if (!del) return;
    setBusy(true);
    try { await billsService.remove(del.$id); toast.success('Bill deleted'); setDel(null); load(); }
    catch (e) { toast.error(errMsg(e, 'Failed to delete bill')); }
    finally { setBusy(false); }
  };

  const title = isAdmin ? 'Bills' : mode === 'teacher' ? 'Class Bills' : 'School Bills';
  const subtitle = isAdmin
    ? 'Parents and class teachers see a bill once you publish it'
    : mode === 'teacher' ? 'Bills issued for your classes' : 'Fees issued for your children’s classes';
  const audience = (b: Bill) => (mode === 'parent' && b.wards?.length ? b.wards.map((w) => `${w.name} (${w.class})`).join(', ') : b.classes.join(', '));

  return (
    <Screen onRefresh={load} refreshing={loading}>
      <PageHeader title={title} subtitle={subtitle}
        right={isAdmin ? <Button small icon="plus" title="New" onPress={openNew} disabled={!classes.length} /> : undefined} />

      {isAdmin ? (
        <>
          <Segmented value={status} onChange={setStatus} options={[{ label: 'All', value: 'all' }, { label: 'Published', value: 'published' }, { label: 'Drafts', value: 'draft' }]} />
          {classes.length > 1 ? <Select value={classFilter} onChange={setClassFilter} placeholder="All classes" options={[{ label: 'All classes', value: '' }, ...classes.map((c) => ({ label: c.name, value: c.name }))]} /> : null}
          {!loading && !classes.length ? <Card><Muted>Add a class under More → Classes before creating a bill.</Muted></Card> : null}
        </>
      ) : mode === 'teacher' && myClassNames.length > 1 ? (
        <Select value={classFilter} onChange={setClassFilter} placeholder="All my classes" options={[{ label: 'All my classes', value: '' }, ...myClassNames.map((c) => ({ label: c, value: c }))]} />
      ) : mode === 'parent' && wards.length > 1 ? (
        <Select value={wardFilter} onChange={setWardFilter} placeholder="All wards" options={[{ label: 'All wards', value: '' }, ...wards]} />
      ) : null}

      {loading && !bills.length ? <Loading /> : !shown.length ? (
        <Card>
          <EmptyState icon="file-text" title={bills.length ? 'No bills match' : 'No bills yet'}
            description={bills.length ? 'Try a different filter.' : isAdmin ? 'Create a bill for one or more classes. It stays a draft until you publish it.'
              : mode === 'teacher' ? 'When the school publishes a bill for one of your classes, it will appear here.' : 'When the school publishes a bill for your child’s class, it will appear here.'} />
        </Card>
      ) : shown.map((b) => (
        <Card key={b.$id} onPress={() => setViewing(b)}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '800', fontSize: 16 }}>{b.title}</Text>
              <Muted>{audience(b)}</Muted>
            </View>
            <Text style={{ fontWeight: '800', fontSize: 17 }}>{naira(b.totalAmount)}</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
            {isAdmin ? <Badge text={b.published ? 'Published' : 'Draft'} tone={b.published ? 'green' : 'amber'} /> : null}
            {period(b) ? <Muted style={{ fontSize: 12 }}>{period(b)}</Muted> : null}
            {b.dueDate ? <Muted style={{ fontSize: 12 }}>Due {fmtDay(b.dueDate)}</Muted> : null}
          </View>
          {isAdmin ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
              <Button small variant="outline" icon="edit-2" title="Edit" onPress={() => openEdit(b)} />
              <Button small variant={b.published ? 'outline' : 'primary'} icon={b.published ? 'eye-off' : 'send'} title={b.published ? 'Unpublish' : 'Publish'} onPress={() => setToggle(b)} />
              <View style={{ flex: 1 }} />
              <IconButton icon="trash-2" danger onPress={() => setDel(b)} />
            </View>
          ) : null}
        </Card>
      ))}

      {/* Detail */}
      <Sheet visible={!!viewing} onClose={() => setViewing(null)} title={viewing?.title ?? ''} subtitle={viewing ? period(viewing) || undefined : undefined}
        footer={isAdmin && viewing ? <Button variant="outline" icon="edit-2" title="Edit" onPress={() => openEdit(viewing)} /> : undefined}>
        {viewing ? (
          <>
            {isAdmin ? <Badge text={viewing.published ? 'Published' : 'Draft'} tone={viewing.published ? 'green' : 'amber'} /> : null}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
              <Muted>For</Muted>
              {viewing.classes.map((c) => <Badge key={c} text={c} tone="gray" />)}
            </View>
            {viewing.wards?.length ? <Muted>Applies to <Text style={{ fontWeight: '700', color: colors.fg }}>{viewing.wards.map((w) => `${w.name} (${w.class})`).join(', ')}</Text></Muted> : null}
            {viewing.description ? <Text>{viewing.description}</Text> : null}
            <Card>
              {viewing.items.map((it, i) => <KV key={`${it.name}-${i}`} k={it.name} v={naira(it.amount)} />)}
              <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 6 }} />
              <KV k="Total" v={naira(viewing.totalAmount)} bold />
            </Card>
            {viewing.dueDate ? <KV k="Due date" v={fmtDay(viewing.dueDate)} /> : null}
            {viewing.paymentInstructions ? (
              <View style={{ gap: 6 }}>
                <Text style={{ fontWeight: '700' }}>How to pay</Text>
                <View style={{ backgroundColor: '#f5f5f5', padding: 12, borderRadius: 10 }}><Text>{viewing.paymentInstructions}</Text></View>
              </View>
            ) : null}
            {viewing.publishedAt ? <Muted style={{ fontSize: 12 }}>Published {fmtStamp(viewing.publishedAt)}</Muted> : null}
          </>
        ) : null}
      </Sheet>

      {/* Create / edit (admin) */}
      {isAdmin ? (
        <Sheet visible={open} onClose={() => setOpen(false)} full title={editing ? 'Edit bill' : 'Create bill'}
          subtitle={editing?.published ? 'Published — changes are visible as soon as you save.' : 'Pick the classes, then list what the bill covers.'}
          footer={editing ? (
            <>
              <Button variant="outline" title="Cancel" onPress={() => setOpen(false)} />
              <Button variant={editing.published ? 'primary' : 'outline'} title="Save" loading={saving} onPress={() => save(false)} />
              {!editing.published ? <Button title="Save & publish" loading={saving} onPress={() => save(true)} /> : null}
            </>
          ) : (
            <>
              <Button variant="outline" title="Save draft" disabled={saving} onPress={() => save(false)} />
              <Button title="Publish" loading={saving} onPress={() => save(true)} />
            </>
          )}>
          <Input label="Title" required placeholder="e.g. Third Term School Fees" value={form.title} onChangeText={(v) => setForm((f) => ({ ...f, title: v }))} />

          <View style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 13, fontWeight: '600' }}>Classes *</Text>
              <View style={{ flexDirection: 'row', gap: 4 }}>
                <Button small variant="ghost" title="All" onPress={() => setClassIds(classes.map((c) => c.$id))} />
                <Button small variant="ghost" title="Clear" disabled={!classIds.length} onPress={() => setClassIds([])} />
              </View>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {classes.map((c) => {
                const on = classIds.includes(c.$id);
                return (
                  <Pressable key={c.$id} onPress={() => toggleClass(c.$id)} accessibilityRole="button" accessibilityState={{ selected: on }}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, borderWidth: 1, borderColor: on ? colors.primary : colors.border, backgroundColor: on ? colors.primary : '#fff' }}>
                    {on ? <Icon name="check" size={14} color={colors.primaryFg} /> : null}
                    <Text style={{ fontSize: 14, fontWeight: '600', color: on ? colors.primaryFg : colors.fg }}>{c.name}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Muted style={{ fontSize: 12 }}>{classIds.length ? `${classIds.length} selected` : 'Parents with a pupil in a selected class will see this bill.'}</Muted>
          </View>

          <Select label="Term" value={form.term} onChange={(v) => setForm((f) => ({ ...f, term: v as Term | '' }))}
            options={[{ label: 'Not specified', value: '' }, ...TERMS.map((t) => ({ label: `${t} term`, value: t }))]} />
          <Input label="Session" placeholder="2025/2026" value={form.session} onChangeText={(v) => setForm((f) => ({ ...f, session: v }))} autoCapitalize="none" />
          <Input label="Due date" hint="Format: YYYY-MM-DD (e.g. 2026-01-31)" placeholder="2026-01-31" value={form.dueDate} onChangeText={(v) => setForm((f) => ({ ...f, dueDate: v }))}
            keyboardType="numbers-and-punctuation" autoCapitalize="none" maxLength={10} />

          <View style={{ gap: 8 }}>
            <Text style={{ fontSize: 13, fontWeight: '600' }}>Bill items *</Text>
            {items.map((it, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                <View style={{ flex: 1 }}><Input placeholder="Item (e.g. Tuition)" value={it.name} onChangeText={(v) => setItem(i, { name: v })} /></View>
                <View style={{ width: 110 }}><NumInput placeholder="₦ Amount" value={it.amount} onChangeText={(v) => setItem(i, { amount: v })} /></View>
                <IconButton icon="x" onPress={() => items.length > 1 && setItems((p) => p.filter((_, idx) => idx !== i))} color={items.length > 1 ? colors.fg : colors.border} />
              </View>
            ))}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Button small variant="outline" icon="plus" title="Add item" onPress={() => setItems((p) => [...p, { name: '', amount: '' }])} />
              <Text><Muted>Total </Muted><Text style={{ fontWeight: '800' }}>{naira(total)}</Text></Text>
            </View>
          </View>

          <Input label="Note to parents" placeholder="Optional" multiline value={form.description} onChangeText={(v) => setForm((f) => ({ ...f, description: v }))} />
          <Input label="How to pay" placeholder="Optional. e.g. bank name and account number" multiline value={form.paymentInstructions} onChangeText={(v) => setForm((f) => ({ ...f, paymentInstructions: v }))} />
        </Sheet>
      ) : null}

      <Confirm visible={!!toggle} loading={busy} danger={false}
        title={toggle?.published ? 'Unpublish this bill?' : 'Publish this bill?'}
        message={toggle?.published
          ? `“${toggle?.title}” will be hidden from parents and teachers. You can publish it again later.`
          : `Parents of pupils in ${toggle?.classes.join(', ')} and those classes’ teachers will be able to see “${toggle?.title}”.`}
        confirmLabel={toggle?.published ? 'Unpublish' : 'Publish'} onConfirm={doToggle} onCancel={() => setToggle(null)} />
      <Confirm visible={!!del} loading={busy} title="Delete this bill?"
        message={`“${del?.title}” will be permanently deleted${del?.published ? ' and removed from what parents and teachers can see' : ''}. This can’t be undone.`}
        onConfirm={doDelete} onCancel={() => setDel(null)} />
    </Screen>
  );
}
