import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Badge, Button, Card, CardTitle, Input, KV, Loading, Muted, Screen, Sheet, toast } from '../../../src/ui';
import { centralAdminService, CentralUser, School } from '../../../src/services/centralAdmin';
import { errMsg } from '../../../src/lib/utils';

export default function SchoolDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [d, setD] = useState<{ school: School; admins: CentralUser[]; counts: Record<string, number> } | null>(null);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => { try { setD(await centralAdminService.getSchool(id)); } catch (e) { toast.error(errMsg(e)); } }, [id]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const add = async () => {
    if (!f.name || !f.email || f.password.length < 8) return toast.error('Name, email and an 8+ character password are required');
    setBusy(true);
    try { await centralAdminService.addSchoolAdmin(id, f); toast.success('Admin added'); setOpen(false); setF({ name: '', email: '', password: '' }); load(); }
    catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  const restore = async () => { try { await centralAdminService.restoreSchool(id); toast.success('School restored'); load(); } catch (e) { toast.error(errMsg(e)); } };

  if (!d) return <Loading />;
  return (
    <Screen onRefresh={load}>
      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontSize: 20, fontWeight: '800', flex: 1 }}>{d.school.name}</Text>
          <Badge text={d.school.deleted_at ? 'removed' : d.school.status} tone={d.school.status === 'active' && !d.school.deleted_at ? 'green' : 'red'} />
        </View>
        {d.school.motto ? <Muted>{d.school.motto}</Muted> : null}{d.school.address ? <Muted>{d.school.address}</Muted> : null}
        {d.school.deleted_at ? <Button small title="Restore school" onPress={restore} style={{ marginTop: 8 }} /> : null}
      </Card>
      <Card><CardTitle>Usage</CardTitle>{Object.entries(d.counts).map(([k, v]) => <KV key={k} k={k} v={v} />)}</Card>
      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><CardTitle>Admins</CardTitle><Button small icon="plus" title="Add" onPress={() => setOpen(true)} /></View>
        {!d.admins.length ? <Muted>No admins yet.</Muted> : d.admins.map((a) => <View key={a.id} style={{ paddingVertical: 6 }}><Text style={{ fontWeight: '600' }}>{a.name}</Text><Muted style={{ fontSize: 12 }}>{a.email}</Muted></View>)}
      </Card>
      <Sheet visible={open} onClose={() => setOpen(false)} title="Add school admin" footer={<Button title="Add admin" onPress={add} loading={busy} />}>
        <Input label="Name" value={f.name} onChangeText={(v) => setF({ ...f, name: v })} />
        <Input label="Email" keyboardType="email-address" autoCapitalize="none" value={f.email} onChangeText={(v) => setF({ ...f, email: v })} />
        <Input label="Password" secure value={f.password} onChangeText={(v) => setF({ ...f, password: v })} />
      </Sheet>
    </Screen>
  );
}
