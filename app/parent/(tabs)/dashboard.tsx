import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Badge, Card, CardTitle, Muted, PageHeader, Row, Screen, StatCard } from '../../../src/ui';
import { useAuth } from '../../../src/store/auth';
import { studentsService } from '../../../src/services/students';
import { resultsService } from '../../../src/services/results';
import { sessionsService } from '../../../src/services/sessions';
import { Result, Student } from '../../../src/lib/types';

export default function ParentDashboard() {
  const user = useAuth((s) => s.user)!;
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [wards, setWards] = useState<Student[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const [session, setSession] = useState('—');
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [w, sess] = await Promise.all([studentsService.getByParent(user.$id), sessionsService.getActive().catch(() => null)]);
      setWards(w); setSession(sess?.year ?? '—');
      const rs = await Promise.all(w.map((x) => resultsService.getByStudent(x.$id).catch(() => [] as Result[])));
      setResults(rs.flat().filter((r) => r.published).sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)));
    } catch { /* offline */ } finally { setLoading(false); }
  }, [user.$id]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <Screen onRefresh={load} refreshing={loading}>
      <PageHeader title={`Welcome, ${user.name.split(' ')[0]}`} subtitle={`Active session: ${session}`} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        <StatCard label="My wards" value={wards.length} icon="users" tint="#059669" onPress={() => router.push('/parent/wards')} />
        <StatCard label="Published results" value={results.length} icon="file-text" tint="#7c3aed" onPress={() => router.push('/parent/results')} />
      </View>
      <Card>
        <CardTitle>Latest results</CardTitle>
        {!results.length ? <Muted>No published results yet. They appear here as soon as a teacher publishes them.</Muted> : results.slice(0, 5).map((r, i) => (
          <Row key={r.$id} last={i === Math.min(results.length, 5) - 1} onPress={() => router.push('/parent/results')}>
            <View style={{ flex: 1 }}><Text style={{ fontWeight: '600' }}>{r.studentName}</Text><Muted style={{ fontSize: 12 }}>{r.term} term · {r.resultType} · {r.session}</Muted></View>
            <Badge text={r.overallGrade || '—'} tone="green" />
          </Row>
        ))}
      </Card>
    </Screen>
  );
}
