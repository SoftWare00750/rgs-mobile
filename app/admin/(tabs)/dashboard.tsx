import { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Badge, Button, Card, CardTitle, Muted, PageHeader, Row, Screen, StatCard } from '../../../src/ui';
import { useAuth } from '../../../src/store/auth';
import { authService } from '../../../src/services/auth';
import { studentsService } from '../../../src/services/students';
import { resultsService } from '../../../src/services/results';
import { classesService } from '../../../src/services/classes';
import { sessionsService } from '../../../src/services/sessions';
import { schoolService } from '../../../src/services/school';
import { Result } from '../../../src/lib/types';

export default function AdminDashboard() {
  const user = useAuth((s) => s.user)!;
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [s, setS] = useState({ teachers: 0, parents: 0, students: 0, classes: 0, results: 0, published: 0, codes: 0, activeCodes: 0 });
  const [session, setSession] = useState('—');
  const [recent, setRecent] = useState<Result[]>([]);
  const [setup, setSetup] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [users, students, results, classes, sess, codes, school] = await Promise.all([
        authService.getAllUsers(), studentsService.getAll(), resultsService.getAll(), classesService.getAll(),
        sessionsService.getActive().catch(() => null), authService.getAuthCodes().catch(() => []), schoolService.get().catch(() => null),
      ]);
      setSession(sess?.year ?? '—'); setSetup(!!school?.name);
      setS({
        teachers: users.filter((u) => u.role === 'teacher').length, parents: users.filter((u) => u.role === 'parent').length,
        students: students.length, classes: classes.length, results: results.length, published: results.filter((r) => r.published).length,
        codes: codes.length, activeCodes: codes.filter((c) => new Date(c.expiresAt) > new Date()).length,
      });
      setRecent(results.slice(0, 5));
    } catch { /* offline */ } finally { setLoading(false); }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <Screen onRefresh={load} refreshing={loading}>
      <PageHeader title={`Welcome, ${user.name.split(' ')[0]}`} subtitle={`Active session: ${session}`} />
      {!setup && (
        <Card style={{ backgroundColor: '#fffbeb', borderColor: '#fde68a' }}>
          <Text style={{ fontWeight: '700' }}>Finish setting up your school</Text>
          <Muted>Add your school name, logo and address — they appear on every result sheet.</Muted>
          <Button small title="Open School Settings" onPress={() => router.push('/admin/settings')} style={{ marginTop: 8 }} />
        </Card>
      )}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        <StatCard label="Teachers" value={s.teachers} icon="users" tint="#2563eb" onPress={() => router.push('/admin/users')} />
        <StatCard label="Parents" value={s.parents} icon="users" tint="#7c3aed" onPress={() => router.push('/admin/users')} />
        <StatCard label="Students" value={s.students} icon="award" tint="#059669" />
        <StatCard label="Classes" value={s.classes} icon="book-open" tint="#d97706" onPress={() => router.push('/admin/classes')} />
        <StatCard label="Results" value={s.results} icon="file-text" tint="#0f172a" sub={`${s.published} published · ${s.results - s.published} draft`} />
        <StatCard label="Auth codes" value={s.codes} icon="key" tint="#dc2626" sub={`${s.activeCodes} active`} onPress={() => router.push('/admin/auth-codes')} />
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
