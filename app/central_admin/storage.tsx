import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Badge, Card, KV, Loading, Muted, Screen, toast } from '../../src/ui';
import { centralAdminService, StorageRow } from '../../src/services/centralAdmin';
import { errMsg, fmtBytes } from '../../src/lib/utils';

export default function Storage() {
  const [rows, setRows] = useState<StorageRow[] | null>(null);
  const load = useCallback(async () => { try { setRows(await centralAdminService.getStorage()); } catch (e) { toast.error(errMsg(e)); setRows([]); } }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  if (!rows) return <Loading />;
  const sorted = [...rows].sort((a, b) => b.estimatedStorageBytes - a.estimatedStorageBytes);
  const max = sorted[0]?.estimatedStorageBytes || 1;
  return (
    <Screen onRefresh={load}>
      <Muted>Estimated storage used per school.</Muted>
      {sorted.map((r) => (
        <Card key={r.schoolId}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text style={{ fontWeight: '700', flex: 1 }}>{r.name}</Text><Badge text={r.status} tone={r.status === 'active' ? 'green' : 'red'} /></View>
          <View style={{ height: 6, backgroundColor: '#eee', borderRadius: 3, marginVertical: 6 }}><View style={{ height: 6, borderRadius: 3, backgroundColor: '#7c3aed', width: `${Math.max(2, (r.estimatedStorageBytes / max) * 100)}%` }} /></View>
          <KV k="Estimated size" v={fmtBytes(r.estimatedStorageBytes)} bold />
          <KV k="Users / Students" v={`${r.userCount} / ${r.studentCount}`} /><KV k="Results / Classes" v={`${r.resultCount} / ${r.classCount}`} />
        </Card>
      ))}
    </Screen>
  );
}
