import { useCallback, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Badge, Card, EmptyState, Loading, Muted, PageHeader, Screen, Select, toast } from '../../../src/ui';
import { ResultDetail } from '../../../src/features/ResultDetail';
import { useAuth } from '../../../src/store/auth';
import { studentsService } from '../../../src/services/students';
import { resultsService } from '../../../src/services/results';
import { Result, Student } from '../../../src/lib/types';
import { errMsg } from '../../../src/lib/utils';
import { colors } from '../../../src/theme';

export default function ParentResults() {
  const user = useAuth((s) => s.user)!;
  const [wards, setWards] = useState<Student[]>([]);
  const [ward, setWard] = useState('');
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(true);
  const [term, setTerm] = useState('all');
  const [session, setSession] = useState('all');
  const [view, setView] = useState<Result | null>(null);

  const loadResults = useCallback(async (id: string) => {
    setLoading(true);
    try { setResults((await resultsService.getByStudent(id)).filter((r) => r.published)); }
    catch (e) { toast.error(errMsg(e, 'Failed to load results')); } finally { setLoading(false); }
  }, []);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const w = await studentsService.getByParent(user.$id); setWards(w);
      const id = ward || w[0]?.$id || ''; setWard(id);
      if (id) await loadResults(id); else setLoading(false);
    } catch (e) { toast.error(errMsg(e)); setLoading(false); }
  }, [user.$id, ward, loadResults]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const sessions = useMemo(() => Array.from(new Set(results.map((r) => r.session))), [results]);
  const shown = results.filter((r) => (term === 'all' || r.term === term) && (session === 'all' || r.session === session));

  return (
    <Screen onRefresh={load} refreshing={loading}>
      <PageHeader title="Results" subtitle="Published results for your wards" />
      {!wards.length && !loading ? <Card><EmptyState icon="users" title="No wards registered" description="Register a ward first (My Wards tab)." /></Card> : (<>
        <Select label="Ward" value={ward} onChange={(v) => { setWard(v); loadResults(v); }} options={wards.map((w) => ({ label: `${w.name} — ${w.class}`, value: w.$id }))} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Select value={session} onChange={setSession} options={[{ label: 'All sessions', value: 'all' }, ...sessions.map((s) => ({ label: s, value: s }))]} /></View>
          <View style={{ flex: 1 }}><Select value={term} onChange={setTerm} options={[{ label: 'All terms', value: 'all' }, { label: 'First', value: 'First' }, { label: 'Second', value: 'Second' }, { label: 'Third', value: 'Third' }]} /></View>
        </View>
        {loading ? <Loading /> : !shown.length ? <Card><EmptyState icon="file-text" title="No published results" description="Results appear here once the teacher publishes them." /></Card> : shown.map((r) => (
          <Card key={r.$id} onPress={() => setView(r)}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ flex: 1 }}><Text style={{ fontWeight: '700', fontSize: 16 }}>{r.term} Term · {r.resultType}</Text><Muted>{r.session} · {r.class}</Muted></View>
              {r.averageScore == null && !r.subjects?.length ? <Badge text="Skills checklist" tone="green" /> : <Badge text={`Grade ${r.overallGrade || '—'}`} tone="green" />}
            </View>
            {r.averageScore == null && !r.subjects?.length ? null : (
              <Text style={{ marginTop: 4 }}>Average <Text style={{ fontWeight: '800' }}>{r.averageScore != null ? Number(r.averageScore).toFixed(1) : '—'}</Text>
                {r.position ? <Text style={{ color: colors.muted }}>  ·  Position {r.position}</Text> : null}</Text>
            )}
          </Card>
        ))}
      </>)}
      <ResultDetail result={view} onClose={() => setView(null)} />
    </Screen>
  );
}
