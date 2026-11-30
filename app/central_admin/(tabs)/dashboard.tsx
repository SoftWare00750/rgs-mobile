import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Card, CardTitle, Muted, PageHeader, Row, Screen, StatCard, toast } from '../../../src/ui';
import { centralAdminService, PlatformOverview } from '../../../src/services/centralAdmin';
import { errMsg, fmtBytes } from '../../../src/lib/utils';

export default function CentralDashboard() {
  const router = useRouter();
  const [o, setO] = useState<PlatformOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true);
    try { setO(await centralAdminService.getOverview()); } catch (e) { toast.error(errMsg(e, 'Failed to load overview')); } finally { setLoading(false); }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const u = o?.usersByRole ?? {};
  return (
    <Screen onRefresh={load} refreshing={loading}>
      <PageHeader title="Platform overview" subtitle="All schools on the platform" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        <StatCard label="Schools" value={o?.totalSchools ?? '—'} icon="briefcase" tint="#7c3aed" onPress={() => router.push('/central_admin/schools')} />
        <StatCard label="Storage" value={fmtBytes(o?.estimatedTotalStorageBytes)} icon="hard-drive" tint="#0891b2" onPress={() => router.push('/central_admin/storage')} />
        <StatCard label="Admins" value={u.admin ?? 0} icon="shield" tint="#0f172a" />
        <StatCard label="Teachers" value={u.teacher ?? 0} icon="users" tint="#2563eb" />
        <StatCard label="Parents" value={u.parent ?? 0} icon="users" tint="#059669" />
      </View>
      <Card>
        <CardTitle>Schools</CardTitle>
        {!o?.schools?.length ? <Muted>No schools yet.</Muted> : o.schools.slice(0, 8).map((s, i, a) => (
          <Row key={s.id} last={i === a.length - 1} onPress={() => router.push(`/central_admin/school/${s.id}` as any)}>
            <View style={{ flex: 1 }}><Text style={{ fontWeight: '600' }}>{s.name}</Text><Muted style={{ fontSize: 12 }}>{s.userCount ?? 0} users · {s.studentCount ?? 0} students · {s.resultCount ?? 0} results</Muted></View>
          </Row>
        ))}
      </Card>
    </Screen>
  );
}
