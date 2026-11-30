import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Badge, Button, Card, Confirm, EmptyState, IconButton, Input, Loading, Muted, Screen, toast } from '../../src/ui';
import { sessionsService } from '../../src/services/sessions';
import { Session } from '../../src/lib/types';
import { check, sessionYear } from '../../src/lib/validation';
import { currentSessionGuess, errMsg } from '../../src/lib/utils';

export default function Sessions() {
  const [list, setList] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [year, setYear] = useState(currentSessionGuess());
  const [busy, setBusy] = useState(false);
  const [del, setDel] = useState<Session | null>(null);
  const load = useCallback(async () => {
    setLoading(true);
    try { setList(await sessionsService.getAll()); } catch (e) { toast.error(errMsg(e)); } finally { setLoading(false); }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const create = async () => {
    const err = check(sessionYear, year); if (err) return toast.error(err);
    setBusy(true);
    try { await sessionsService.create(year, list.length === 0); toast.success('Session created'); load(); }
    catch (e) { toast.error(errMsg(e, 'Failed to create session')); } finally { setBusy(false); }
  };
  const activate = async (s: Session) => { try { await sessionsService.setActive(s.$id); toast.success(`${s.year} is now active`); load(); } catch (e) { toast.error(errMsg(e)); } };
  const remove = async () => { if (!del) return; try { await sessionsService.remove(del.$id); setDel(null); load(); } catch (e) { toast.error(errMsg(e)); } };

  return (
    <Screen onRefresh={load} refreshing={loading}>
      <Card style={{ gap: 12 }}>
        <Text style={{ fontWeight: '700', fontSize: 16 }}>Create academic session</Text>
        <Input label="Session year" placeholder="2025/2026" value={year} onChangeText={setYear} keyboardType="numbers-and-punctuation" />
        <Button icon="plus" title="Create session" onPress={create} loading={busy} full />
      </Card>
      {loading && !list.length ? <Loading /> : !list.length ? <Card><EmptyState icon="calendar" title="No sessions" description="Create one so teachers can start entering results." /></Card> : list.map((s) => (
        <Card key={s.$id}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ flex: 1 }}><Text style={{ fontSize: 18, fontWeight: '800' }}>{s.year}</Text><Muted style={{ fontSize: 12 }}>Created {new Date(s.createdAt).toLocaleDateString()}</Muted></View>
            {s.isActive ? <Badge text="Active" tone="green" /> : <Button small variant="outline" title="Activate" onPress={() => activate(s)} />}
            <IconButton icon="trash-2" danger onPress={() => setDel(s)} />
          </View>
        </Card>
      ))}
      <Confirm visible={!!del} title="Delete session?" message={`Delete ${del?.year}?`} onConfirm={remove} onCancel={() => setDel(null)} />
    </Screen>
  );
}
