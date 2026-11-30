/** Students list + add/edit sheet, shared by Admin (all students) and Teacher (own classes). */
import { useCallback, useState } from 'react';
import { Image, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Badge, Button, Card, Confirm, EmptyState, ImageField, IconButton, Input, Loading, Muted, PageHeader, Screen, Select, Sheet, Icon, toast } from '../ui';
import { useAuth } from '../store/auth';
import { studentsService, StudentInput } from '../services/students';
import { classesService } from '../services/classes';
import { authService } from '../services/auth';
import { Student, User, CLASS_OPTIONS } from '../lib/types';
import { errMsg } from '../lib/utils';
import { colors } from '../theme';

const blank: StudentInput = { name: '', admissionNumber: '', class: '', parentId: '', gender: 'Male', dateOfBirth: '', guardianName: '', guardianPhone: '', address: '', photo: '' };

export function StudentsScreen({ mode }: { mode: 'teacher' | 'admin' }) {
  const user = useAuth((s) => s.user)!;
  const [loading, setLoading] = useState(true);
  const [list, setList] = useState<Student[]>([]);
  const [parents, setParents] = useState<User[]>([]);
  const [classNames, setClassNames] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [form, setForm] = useState<StudentInput>(blank);
  const [saving, setSaving] = useState(false);
  const [del, setDel] = useState<Student | null>(null);
  const [q, setQ] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const classes = await (mode === 'teacher' ? classesService.getByTeacher(user.$id) : classesService.getAll()).catch(() => []);
      setClassNames(mode === 'teacher' || classes.length ? classes.map((c) => c.name) : [...CLASS_OPTIONS]);
      if (mode === 'admin') setList(await studentsService.getAll());
      else {
        const lists = await Promise.all(classes.map((c) => studentsService.getByClass(c.name).catch(() => [] as Student[])));
        setList(lists.flat().filter((s, i, a) => a.findIndex((x) => x.$id === s.$id) === i));
      }
      authService.getAllUsers().then((u) => setParents(u.filter((x) => x.role === 'parent'))).catch(() => {});
    } catch (e) { toast.error(errMsg(e, 'Failed to load students')); }
    finally { setLoading(false); }
  }, [mode, user.$id]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const openNew = () => { setEditing(null); setForm(blank); setOpen(true); };
  const openEdit = (s: Student) => { setEditing(s); setForm({ ...s }); setOpen(true); };
  const set = (k: keyof StudentInput, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const save = async () => {
    if (!form.name?.trim() || !form.admissionNumber?.trim() || !form.class || !form.parentId) return toast.error('Name, admission number, class and parent are required');
    setSaving(true);
    try {
      if (editing) { await studentsService.update(editing.$id, form); toast.success('Student updated'); }
      else {
        if (await studentsService.admissionExists(form.admissionNumber!.trim())) { setSaving(false); return toast.error('Admission number already exists'); }
        const saved = await studentsService.create({ ...form, admissionNumber: form.admissionNumber!.trim() });
        saved.storageSource === 'sheets_fallback' ? toast.warning('Saved to backup storage — the main database is full.') : toast.success('Student created');
      }
      setOpen(false); load();
    } catch (e) { toast.error(errMsg(e, 'Failed to save student')); }
    finally { setSaving(false); }
  };
  const remove = async () => {
    if (!del) return;
    try { await studentsService.remove(del.$id); toast.success('Student deleted'); setDel(null); load(); }
    catch (e) { toast.error(errMsg(e, 'Failed to delete')); }
  };

  const parentName = (id: string) => parents.find((p) => p.$id === id)?.name || '—';
  const shown = list.filter((s) => !q.trim() || `${s.name} ${s.admissionNumber} ${s.class}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <Screen onRefresh={load} refreshing={loading}>
      <PageHeader title={mode === 'admin' ? 'Students' : 'My Students'} subtitle={`${list.length} enrolled`} right={<Button small icon="plus" title="Add" onPress={openNew} />} />
      <Input placeholder="Search name, admission no. or class" value={q} onChangeText={setQ} />
      {loading && !list.length ? <Loading /> : !shown.length ? (
        <Card><EmptyState icon="users" title="No students found" description="Add a student to get started." /></Card>
      ) : shown.map((s) => (
        <Card key={s.$id} onPress={() => openEdit(s)}>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: '#ececec', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
              {s.photo ? <Image source={{ uri: s.photo }} style={{ width: 48, height: 48 }} /> : <Icon name="user" color={colors.muted} />}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '700', fontSize: 16 }}>{s.name}</Text>
              <Muted>{s.admissionNumber} · {s.class}</Muted>
              <Muted style={{ fontSize: 12 }}>Parent: {parentName(s.parentId)}</Muted>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 4 }}>
              {s.storageSource === 'sheets_fallback' ? <Badge text="Backup" tone="amber" /> : null}
              <IconButton icon="trash-2" danger onPress={() => setDel(s)} />
            </View>
          </View>
        </Card>
      ))}

      <Sheet visible={open} onClose={() => setOpen(false)} full title={editing ? 'Edit student' : 'Add student'}
        footer={<><Button variant="outline" title="Cancel" onPress={() => setOpen(false)} /><Button title={editing ? 'Save changes' : 'Create'} onPress={save} loading={saving} /></>}>
        <ImageField label="Photo" round value={form.photo} onChange={(v) => set('photo', v)} hint="Resized automatically" />
        <Input label="Full name" required value={form.name} onChangeText={(v) => set('name', v)} />
        <Input label="Admission number" required editable={!editing} value={form.admissionNumber} onChangeText={(v) => set('admissionNumber', v)} autoCapitalize="characters" />
        <Select label="Class" required value={form.class || ''} onChange={(v) => set('class', v)} options={classNames.map((c) => ({ label: c, value: c }))} />
        <Select label="Gender" required value={form.gender || ''} onChange={(v) => set('gender', v)} options={[{ label: 'Male', value: 'Male' }, { label: 'Female', value: 'Female' }]} />
        <Input label="Date of birth" placeholder="YYYY-MM-DD" value={form.dateOfBirth} onChangeText={(v) => set('dateOfBirth', v)} />
        <Select label="Parent / guardian" required value={form.parentId || ''} onChange={(v) => set('parentId', v)} options={parents.map((p) => ({ label: p.name, value: p.$id }))} placeholder={parents.length ? 'Select parent' : 'No parents registered yet'} disabled={!!editing} />
        <Input label="Guardian name" value={form.guardianName} onChangeText={(v) => set('guardianName', v)} />
        <Input label="Guardian phone" keyboardType="phone-pad" value={form.guardianPhone} onChangeText={(v) => set('guardianPhone', v)} />
        <Input label="Address" multiline value={form.address} onChangeText={(v) => set('address', v)} />
      </Sheet>
      <Confirm visible={!!del} title="Delete student?" message={`${del?.name} and the record will be permanently removed.`} onConfirm={remove} onCancel={() => setDel(null)} />
    </Screen>
  );
}
