import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Badge, Card, CardTitle, Muted, PageHeader, Row, Screen, StatCard } from '../../../src/ui';
import { useAuth } from '../../../src/store/auth';
import { classesService } from '../../../src/services/classes';
import { studentsService } from '../../../src/services/students';
import { resultsService } from '../../../src/services/results';
import { sessionsService } from '../../../src/services/sessions';
import { Result } from '../../../src/lib/types';

export default function TeacherDashboard() {
  const user = useAuth((s) => s.user)!;
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [st, setSt] = useState({ classes: 0, students: 0, total: 0, published: 0, drafts: 0 });
  const [session, setSession] = useState('—');
  const [recent, setRecent] = useState<Result[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [classes, sess, all] = await Promise.all([
        classesService.getByTeacher(user.$id), sessionsService.getActive().catch(() => null), resultsService.getAll().catch(() => [] as Result[]),
      ]);
      setSession(sess?.year ?? '—');
      const mine = all.filter((r) => r.createdBy === user.$id);
      const counts = await Promise.all(classes.map(async (c) => (await studentsService.getByClass(c.name).catch(() => [])).length));
      setSt({ classes: classes.length, students: counts.reduce((a, b) => a + b, 0), total: mine.length, published: mine.filter((r) => r.published).length, drafts: mine.filter((r) => !r.published).length });
      setRecent(mine.slice(0, 5));
    } catch { /* offline */ } finally { setLoading(false); }
  }, [user.$id]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <Screen onRefresh={load} refreshing={loading}>
      <PageHeader title={`Welcome, ${user.name.split(' ')[0]}`} subtitle={`Active session: ${session}`} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        <StatCard label="My classes" value={st.classes} icon="book-open" tint="#2563eb" onPress={() => router.push('/teacher/classes')} />
        <StatCard label="My students" value={st.students} icon="users" tint="#059669" onPress={() => router.push('/teacher/students')} />
        <StatCard label="Results" value={st.total} icon="file-text" tint="#7c3aed" sub={`${st.drafts} draft`} onPress={() => router.push('/teacher/results')} />
        <StatCard label="Published" value={st.published} icon="check-circle" tint="#d97706" />
      </View>
      <Card>
        <CardTitle>Recent results</CardTitle>
        {!recent.length ? <Muted>No results yet.</Muted> : recent.map((r, i) => (
          <Row key={r.$id} last={i === recent.length - 1}>
            <View style={{ flex: 1 }}><Text style={{ fontWeight: '600' }}>{r.studentName}</Text><Muted style={{ fontSize: 12 }}>{r.class} · {r.term} · {r.resultType}</Muted></View>
            <Badge text={r.published ? 'Published' : 'Draft'} tone={r.published ? 'green' : 'amber'} />
          </Row>
        ))}
      </Card>
    </Screen>
  );
}
