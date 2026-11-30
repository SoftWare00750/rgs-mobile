import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Badge, Button, Card, Confirm, EmptyState, IconButton, Input, Loading, Muted, PageHeader, Screen, Sheet, toast } from '../../../src/ui';
import { centralAdminService, School } from '../../../src/services/centralAdmin';
import { errMsg } from '../../../src/lib/utils';

const blank = { name: '', address: '', motto: '', adminName: '', adminEmail: '', adminPassword: '' };
export default function Schools() {
  const router = useRouter();
  const [list, setList] = useState<School[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState(blank);
  const [saving, setSaving] = useState(false);
  const [del, setDel] = useState<School | null>(null);
  const load = useCallback(async () => {
    setLoading(true);
    try { setList(await centralAdminService.getSchools()); } catch (e) { toast.error(errMsg(e, 'Failed to load schools')); } finally { setLoading(false); }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const create = async () => {
    if (!f.name.trim()) return toast.error('School name is required');
    setSaving(true);
    try { await centralAdminService.createSchool({ ...f, name: f.name.trim() }); toast.success('School onboarded'); setOpen(false); setF(blank); load(); }
    catch (e) { toast.error(errMsg(e, 'Failed to create school')); } finally { setSaving(false); }
  };
  const toggle = async (s: School) => {
    try { await centralAdminService.updateSchool(s.id, { status: s.status === 'active' ? 'suspended' : 'active' }); toast.success(s.status === 'active' ? 'School suspended' : 'School reactivated'); load(); }
    catch (e) { toast.error(errMsg(e)); }
  };
  const remove = async () => { if (!del) return; try { await centralAdminService.deleteSchool(del.id); toast.success('School removed (recoverable)'); setDel(null); load(); } catch (e) { toast.error(errMsg(e)); } };

  return (
    <Screen onRefresh={load} refreshing={loading}>
      <PageHeader title="Schools" subtitle={`${list.length} on the platform`} right={<Button small icon="plus" title="Onboard" onPress={() => setOpen(true)} />} />
      {loading && !list.length ? <Loading /> : !list.length ? <Card><EmptyState icon="briefcase" title="No schools yet" /></Card> : list.map((s) => (
        <Card key={s.id} onPress={() => router.push(`/central_admin/school/${s.id}` as any)}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ flex: 1 }}><Text style={{ fontWeight: '700', fontSize: 16 }}>{s.name}</Text>{s.address ? <Muted style={{ fontSize: 12 }}>{s.address}</Muted> : null}</View>
            <Badge text={s.status} tone={s.status === 'active' ? 'green' : 'red'} />
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
            <IconButton icon={s.status === 'active' ? 'pause-circle' : 'play-circle'} onPress={() => toggle(s)} />
            <IconButton icon="trash-2" danger onPress={() => setDel(s)} />
          </View>
        </Card>
      ))}
      <Sheet visible={open} onClose={() => setOpen(false)} full title="Onboard a school" subtitle="Optionally create the school's first admin."
        footer={<><Button variant="outline" title="Cancel" onPress={() => setOpen(false)} /><Button title="Create" onPress={create} loading={saving} /></>}>
        <Input label="School name" required value={f.name} onChangeText={(v) => setF({ ...f, name: v })} />
        <Input label="Address" value={f.address} onChangeText={(v) => setF({ ...f, address: v })} />
        <Input label="Motto" value={f.motto} onChangeText={(v) => setF({ ...f, motto: v })} />
        <Input label="Admin name" value={f.adminName} onChangeText={(v) => setF({ ...f, adminName: v })} />
        <Input label="Admin email" keyboardType="email-address" autoCapitalize="none" value={f.adminEmail} onChangeText={(v) => setF({ ...f, adminEmail: v })} />
        <Input label="Admin password" secure value={f.adminPassword} onChangeText={(v) => setF({ ...f, adminPassword: v })} />
      </Sheet>
      <Confirm visible={!!del} title="Remove school?" message={`${del?.name} will be removed. This is recoverable from the school's page.`} confirmLabel="Remove" onConfirm={remove} onCancel={() => setDel(null)} />
    </Screen>
  );
}
