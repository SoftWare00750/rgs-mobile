import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { Badge, Button, Card, Confirm, EmptyState, IconButton, Loading, Muted, Screen, Segmented, toast } from '../../src/ui';
import { authService, AuthCodeRow } from '../../src/services/auth';
import { UserRole } from '../../src/lib/types';
import { errMsg, fmtDate } from '../../src/lib/utils';

export default function AuthCodes() {
  const [codes, setCodes] = useState<AuthCodeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<UserRole>('teacher');
  const [busy, setBusy] = useState(false);
  const [del, setDel] = useState<AuthCodeRow | null>(null);
  const load = useCallback(async () => {
    setLoading(true);
    try { setCodes(await authService.getAuthCodes()); } catch (e) { toast.error(errMsg(e, 'Failed to load codes')); }
    finally { setLoading(false); }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const gen = async () => {
    setBusy(true);
    try { await authService.generateAuthCode(role); toast.success('Code generated'); load(); }
    catch (e) { toast.error(errMsg(e, 'Failed to generate code')); }
    finally { setBusy(false); }
  };
  const copy = async (c: string) => { await Clipboard.setStringAsync(c); toast.success('Code copied'); };
  const remove = async () => {
    if (!del) return;
    try { await authService.deleteAuthCode(del.$id); setDel(null); load(); } catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <Screen onRefresh={load} refreshing={loading}>
      <Card style={{ gap: 12 }}>
        <Text style={{ fontWeight: '700', fontSize: 16 }}>Generate a code</Text>
        <Muted>A 6-digit code can register any number of users for its role and stays valid for 7 days unless you delete it.</Muted>
        <Segmented value={role} onChange={(v) => setRole(v as UserRole)} options={[{ label: 'Teacher', value: 'teacher' }, { label: 'Parent', value: 'parent' }]} />
        <Button icon="key" title="Generate" onPress={gen} loading={busy} full />
      </Card>
      {loading && !codes.length ? <Loading /> : !codes.length ? <Card><EmptyState icon="key" title="No codes yet" /></Card> : codes.map((c) => {
        const expired = new Date(c.expiresAt) < new Date();
        return (
          <Card key={c.$id} style={{ opacity: expired ? 0.6 : 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={{ fontSize: 26, fontWeight: '800', letterSpacing: 4, flex: 1 }}>{c.code}</Text>
              <IconButton icon="copy" onPress={() => copy(c.code)} /><IconButton icon="trash-2" danger onPress={() => setDel(c)} />
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Badge text={c.role} tone={c.role === 'teacher' ? 'blue' : 'violet'} /><Badge text={expired ? 'Expired' : 'Active'} tone={expired ? 'red' : 'green'} />
            </View>
            <Muted style={{ fontSize: 12 }}>Used {c.useCount}× · Expires {fmtDate(c.expiresAt)}</Muted>
          </Card>
        );
      })}
      <Confirm visible={!!del} title="Delete code?" message="Nobody will be able to register with this code any more." onConfirm={remove} onCancel={() => setDel(null)} />
    </Screen>
  );
}
