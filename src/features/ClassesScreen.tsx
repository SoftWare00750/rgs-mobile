/** Admin: create/edit/delete classes + subject lists + teacher assignment.  Teacher: read-only "My Classes". */
import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Badge, Button, Card, Confirm, EmptyState, IconButton, Input, Loading, Muted, PageHeader, Screen, Select, Sheet, toast } from '../ui';
import { useAuth } from '../store/auth';
import { classesService } from '../services/classes';
import { studentsService } from '../services/students';
import { authService } from '../services/auth';
import { Class, ClassCategory, CLASS_OPTIONS, User, getSubjectsByCategory } from '../lib/types';
import { errMsg } from '../lib/utils';

const categoryOf = (name: string): ClassCategory =>
  name.includes('Nursery') ? 'Nursery' : name.includes('Kindergarten') ? 'Kindergarten' : name.startsWith('JSS') ? 'JSS' : name.startsWith('SS') ? 'SSS' : 'Primary';

export function ClassesScreen({ mode }: { mode: 'teacher' | 'admin' }) {
  const user = useAuth((s) => s.user)!;
  const [loading, setLoading] = useState(true);
  const [classes, setClasses] = useState<Class[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [teachers, setTeachers] = useState<User[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Class | null>(null);
  const [name, setName] = useState('');
  const [teacher, setTeacher] = useState('');
  const [subjects, setSubjects] = useState<string[]>([]);
  const [newSub, setNewSub] = useState('');
  const [saving, setSaving] = useState(false);
  const [del, setDel] = useState<Class | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const cls = mode === 'teacher' ? await classesService.getByTeacher(user.$id) : await classesService.getAll();
      setClasses(cls);
      if (mode === 'admin') authService.getAllUsers().then((u) => setTeachers(u.filter((x) => x.role === 'teacher'))).catch(() => {});
      const entries = await Promise.all(cls.map(async (c) => [c.$id, (await studentsService.getByClass(c.name).catch(() => [])).length] as const));
      setCounts(Object.fromEntries(entries));
    } catch (e) { toast.error(errMsg(e, 'Failed to load classes')); }
    finally { setLoading(false); }
  }, [mode, user.$id]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const openNew = () => { setEditing(null); setName(''); setTeacher(''); setSubjects([]); setOpen(true); };
  const openEdit = (c: Class) => { setEditing(c); setName(c.name); setTeacher(c.assignedTeacherId || ''); setSubjects(c.subjects?.length ? c.subjects : getSubjectsByCategory(c.name)); setOpen(true); };
  const pickName = (v: string) => { setName(v); if (!editing) setSubjects(getSubjectsByCategory(v)); };
  const addSub = () => {
    const n = newSub.trim(); if (!n) return;
    if (subjects.some((s) => s.toLowerCase() === n.toLowerCase())) return toast.error('Subject is already added');
    setSubjects([...subjects, n]); setNewSub('');
  };
  const save = async () => {
    if (!name) return toast.error('Please select a class name');
    setSaving(true);
    try {
      if (editing) await classesService.update(editing.$id, { assignedTeacherId: teacher, subjects });
      else await classesService.create({ name, category: categoryOf(name), assignedTeacherId: teacher || undefined, subjects });
      toast.success(editing ? 'Class updated' : 'Class created'); setOpen(false); load();
    } catch (e) { toast.error(errMsg(e, 'Failed to save class')); }
    finally { setSaving(false); }
  };
  const remove = async () => {
    if (!del) return;
    try { await classesService.remove(del.$id); toast.success('Class deleted'); setDel(null); load(); }
    catch (e) { toast.error(errMsg(e, 'Failed to delete class')); }
  };
  const tName = (id?: string) => teachers.find((t) => t.$id === id)?.name;

  return (
    <Screen onRefresh={load} refreshing={loading}>
      <PageHeader title={mode === 'admin' ? 'Classes' : 'My Classes'} subtitle={`${classes.length} class${classes.length === 1 ? '' : 'es'}`}
        right={mode === 'admin' ? <Button small icon="plus" title="Add" onPress={openNew} /> : undefined} />
      {loading && !classes.length ? <Loading /> : !classes.length ? (
        <Card><EmptyState icon="book-open" title="No classes yet" description={mode === 'admin' ? 'Create a class to begin.' : 'No class has been assigned to you yet.'} /></Card>
      ) : classes.map((c) => (
        <Card key={c.$id} onPress={mode === 'admin' ? () => openEdit(c) : undefined}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontWeight: '800', fontSize: 17 }}>{c.name}</Text>
            <Badge text={c.category} tone={c.category === 'JSS' ? 'violet' : c.category === 'SSS' ? 'amber' : 'blue'} />
          </View>
          <Muted>{counts[c.$id] ?? 0} students · {c.subjects?.length ?? 0} subjects</Muted>
          {mode === 'admin' ? <Muted>Teacher: {tName(c.assignedTeacherId) || 'Unassigned'}</Muted> : null}
          {mode === 'admin' ? <View style={{ alignItems: 'flex-end' }}><IconButton icon="trash-2" danger onPress={() => setDel(c)} /></View> : null}
        </Card>
      ))}

      <Sheet visible={open} onClose={() => setOpen(false)} full title={editing ? 'Edit class' : 'Add class'} subtitle="Configure the subjects and teacher for this class."
        footer={<><Button variant="outline" title="Cancel" onPress={() => setOpen(false)} /><Button title="Save" onPress={save} loading={saving} /></>}>
        <Select label="Class name" required disabled={!!editing} value={name} onChange={pickName} options={CLASS_OPTIONS.map((c) => ({ label: c, value: c }))} />
        <Select label="Assigned teacher" value={teacher} onChange={setTeacher} options={[{ label: 'Unassigned', value: '' }, ...teachers.map((t) => ({ label: t.name, value: t.$id }))]} />
        <Text style={{ fontWeight: '600' }}>Subjects ({subjects.length})</Text>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
          <View style={{ flex: 1 }}><Input placeholder="Add a subject" value={newSub} onChangeText={setNewSub} onSubmitEditing={addSub} /></View>
          <Button variant="secondary" icon="plus" onPress={addSub} />
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {subjects.map((s) => (
            <View key={s} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#f0f0f0', borderRadius: 999, paddingLeft: 12 }}>
              <Text style={{ fontSize: 13 }}>{s}</Text><IconButton icon="x" onPress={() => setSubjects(subjects.filter((x) => x !== s))} />
            </View>
          ))}
          {!subjects.length ? <Muted>No subjects added yet.</Muted> : null}
        </View>
      </Sheet>
      <Confirm visible={!!del} title="Delete class?" message={`Delete ${del?.name}? Students keep their records but lose this class link.`} onConfirm={remove} onCancel={() => setDel(null)} />
    </Screen>
  );
}
