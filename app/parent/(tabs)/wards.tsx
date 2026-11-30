import { useCallback, useState } from 'react';
import { Image, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Button, Card, Confirm, EmptyState, IconButton, ImageField, Icon, Input, Loading, Muted, PageHeader, Screen, Select, Sheet, toast } from '../../../src/ui';
import { useAuth } from '../../../src/store/auth';
import { studentsService } from '../../../src/services/students';
import { classesService } from '../../../src/services/classes';
import { Student, CLASS_OPTIONS } from '../../../src/lib/types';
import { errMsg } from '../../../src/lib/utils';
import { colors } from '../../../src/theme';

const blank = { name: '', admissionNumber: '', class: '', dateOfBirth: '', gender: 'Male' as 'Male' | 'Female', photo: '' };

export default function Wards() {
  const user = useAuth((s) => s.user)!;
  const [wards, setWards] = useState<Student[]>([]);
  const [classes, setClasses] = useState<string[]>([...CLASS_OPTIONS]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState(blank);
  const [saving, setSaving] = useState(false);
  const [del, setDel] = useState<Student | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try { setWards(await studentsService.getByParent(user.$id)); } catch (e) { toast.error(errMsg(e, 'Failed to load wards')); }
    classesService.getAll().then((c) => c.length && setClasses(c.map((x) => x.name))).catch(() => {});
    setLoading(false);
  }, [user.$id]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const save = async () => {
    if (!f.name.trim()) return toast.error("Please enter the child's full name");
    if (!f.admissionNumber.trim()) return toast.error('Please enter an admission number');
    if (!f.class) return toast.error('Please select a class');
    setSaving(true);
    try {
      if (await studentsService.admissionExists(f.admissionNumber.trim())) { setSaving(false); return toast.error('This admission number is already registered'); }
      const saved = await studentsService.create({ ...f, admissionNumber: f.admissionNumber.trim(), parentId: user.$id, guardianName: user.name, guardianPhone: user.phone || '' });
      saved.storageSource === 'sheets_fallback' ? toast.warning('Saved to backup storage — the main database is full.') : toast.success('Ward registered');
      setOpen(false); setF(blank); load();
    } catch (e) { toast.error(errMsg(e, 'Failed to register ward')); } finally { setSaving(false); }
  };
  const remove = async () => { if (!del) return; try { await studentsService.remove(del.$id); toast.success('Ward removed'); setDel(null); load(); } catch (e) { toast.error(errMsg(e)); } };

  return (
    <Screen onRefresh={load} refreshing={loading}>
      <PageHeader title="My Wards" subtitle={`${wards.length} registered`} right={<Button small icon="plus" title="Add ward" onPress={() => setOpen(true)} />} />
      {loading && !wards.length ? <Loading /> : !wards.length ? (
        <Card><EmptyState icon="users" title="No wards yet" description="If the school already added your child they appear here automatically. Otherwise, register them." /></Card>
      ) : wards.map((w) => (
        <Card key={w.$id}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: '#ececec', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
              {w.photo ? <Image source={{ uri: w.photo }} style={{ width: 52, height: 52 }} /> : <Icon name="user" color={colors.muted} />}
            </View>
            <View style={{ flex: 1 }}><Text style={{ fontWeight: '700', fontSize: 16 }}>{w.name}</Text><Muted>{w.admissionNumber} · {w.class}</Muted><Muted style={{ fontSize: 12 }}>{w.gender}</Muted></View>
            <IconButton icon="trash-2" danger onPress={() => setDel(w)} />
          </View>
        </Card>
      ))}
      <Sheet visible={open} onClose={() => setOpen(false)} title="Register a ward" full
        footer={<><Button variant="outline" title="Cancel" onPress={() => setOpen(false)} /><Button title="Register" onPress={save} loading={saving} /></>}>
        <ImageField label="Photo" round value={f.photo} onChange={(v) => setF({ ...f, photo: v })} />
        <Input label="Child's full name" required value={f.name} onChangeText={(v) => setF({ ...f, name: v })} />
        <Input label="Admission number" required autoCapitalize="characters" value={f.admissionNumber} onChangeText={(v) => setF({ ...f, admissionNumber: v })} />
        <Select label="Class" required value={f.class} onChange={(v) => setF({ ...f, class: v })} options={classes.map((c) => ({ label: c, value: c }))} />
        <Select label="Gender" value={f.gender} onChange={(v) => setF({ ...f, gender: v as any })} options={[{ label: 'Male', value: 'Male' }, { label: 'Female', value: 'Female' }]} />
        <Input label="Date of birth" placeholder="YYYY-MM-DD" value={f.dateOfBirth} onChangeText={(v) => setF({ ...f, dateOfBirth: v })} />
      </Sheet>
      <Confirm visible={!!del} title="Remove ward?" message={`Remove ${del?.name}? Their results will no longer be linked to you.`} confirmLabel="Remove" onConfirm={remove} onCancel={() => setDel(null)} />
    </Screen>
  );
}
