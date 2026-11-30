import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Badge, Card, Confirm, EmptyState, IconButton, Loading, Muted, Screen, Segmented, toast, roleTone } from '../../src/ui';
import { authService } from '../../src/services/auth';
import { useAuth } from '../../src/store/auth';
import { User } from '../../src/lib/types';
import { errMsg } from '../../src/lib/utils';

export default function UsersScreen() {
  const me = useAuth((s) => s.user)!;
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [del, setDel] = useState<User | null>(null);
  const load = useCallback(async () => {
    setLoading(true);
    try { setUsers(await authService.getAllUsers()); } catch (e) { toast.error(errMsg(e, 'Failed to fetch users')); }
    finally { setLoading(false); }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const shown = filter === 'all' ? users : users.filter((u) => u.role === filter);
  const n = (r: string) => users.filter((u) => u.role === r).length;
  const remove = async () => {
    if (!del) return;
    if (del.$id === me.$id) { setDel(null); return toast.error('You cannot delete your own account'); }
    try { await authService.deleteUser(del.$id); toast.success('User deleted'); setDel(null); load(); }
    catch (e) { toast.error(errMsg(e, 'Failed to delete user')); }
  };
  return (
    <Screen onRefresh={load} refreshing={loading}>
      <Segmented value={filter} onChange={setFilter} options={[
        { label: `All ${users.length}`, value: 'all' }, { label: `Teachers ${n('teacher')}`, value: 'teacher' }, { label: `Parents ${n('parent')}`, value: 'parent' }, { label: `Admins ${n('admin')}`, value: 'admin' }]} />
      {loading && !users.length ? <Loading /> : !shown.length ? <Card><EmptyState icon="users" title="No users" /></Card> : shown.map((u) => (
        <Card key={u.$id}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontWeight: '700', fontSize: 16 }}>{u.name}</Text>
              <Muted>{u.email}</Muted>{u.phone ? <Muted style={{ fontSize: 12 }}>{u.phone}</Muted> : null}
              <View style={{ marginTop: 4 }}><Badge text={u.role || ''} tone={roleTone(u.role)} /></View>
            </View>
            {u.$id !== me.$id && <IconButton icon="trash-2" danger onPress={() => setDel(u)} />}
          </View>
        </Card>
      ))}
      <Confirm visible={!!del} title="Delete user?" message={`${del?.name} will lose access immediately.`} onConfirm={remove} onCancel={() => setDel(null)} />
    </Screen>
  );
}
