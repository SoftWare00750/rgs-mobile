import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Badge, Card, Confirm, EmptyState, IconButton, Loading, Muted, Screen, Select, toast, roleTone } from '../../../src/ui';
import { centralAdminService, CentralUser } from '../../../src/services/centralAdmin';
import { errMsg } from '../../../src/lib/utils';

export default function CentralUsers() {
  const [users, setUsers] = useState<CentralUser[]>([]);
  const [role, setRole] = useState('all');
  const [loading, setLoading] = useState(true);
  const [del, setDel] = useState<CentralUser | null>(null);
  const load = useCallback(async (r = role) => {
    setLoading(true);
    try { setUsers(await centralAdminService.getUsers(r !== 'all' ? { role: r } : undefined)); } catch (e) { toast.error(errMsg(e, 'Failed to load users')); } finally { setLoading(false); }
  }, [role]);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const remove = async () => { if (!del) return; try { await centralAdminService.deleteUser(del.id); toast.success('User deleted'); setDel(null); load(); } catch (e) { toast.error(errMsg(e)); } };

  return (
    <Screen onRefresh={() => load()} refreshing={loading}>
      <Select value={role} onChange={(v) => { setRole(v); load(v); }} options={[{ label: 'All roles', value: 'all' }, { label: 'Admins', value: 'admin' }, { label: 'Teachers', value: 'teacher' }, { label: 'Parents', value: 'parent' }, { label: 'Central admins', value: 'central_admin' }]} />
      {loading && !users.length ? <Loading /> : !users.length ? <Card><EmptyState icon="users" title="No users" /></Card> : users.map((u) => (
        <Card key={u.id}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1, gap: 2 }}><Text style={{ fontWeight: '700' }}>{u.name}</Text><Muted style={{ fontSize: 13 }}>{u.email}</Muted><View style={{ marginTop: 4 }}><Badge text={u.role} tone={roleTone(u.role)} /></View></View>
            <IconButton icon="trash-2" danger onPress={() => setDel(u)} />
          </View>
        </Card>
      ))}
      <Confirm visible={!!del} title="Delete user?" message={`${del?.name} will lose access. Central admins can restore deleted users.`} onConfirm={remove} onCancel={() => setDel(null)} />
    </Screen>
  );
}
