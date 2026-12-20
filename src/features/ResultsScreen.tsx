/** Results list shared by Teacher (create / publish / delete / PDF) and Admin (review all / publish / delete / PDF). */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Badge, Button, Card, Confirm, EmptyState, IconButton, Input, Loading, Muted, PageHeader, Screen, Select, Sheet, toast } from '../ui';
import { ResultWizard } from './ResultWizard';
import { ResultDetail } from './ResultDetail';
import { useAuth } from '../store/auth';
import { resultsService } from '../services/results';
import { studentsService } from '../services/students';
import { classesService } from '../services/classes';
import { sessionsService } from '../services/sessions';
import { downloadResultPdf } from '../pdf';
import { Result, Session, Student } from '../lib/types';
import { errMsg } from '../lib/utils';
import { colors } from '../theme';

export function ResultsScreen({ mode }: { mode: 'teacher' | 'admin' }) {
  const user = useAuth((s) => s.user)!;
  const [loading, setLoading] = useState(true);
  const [results, setResults] = useState<Result[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [classSubjects, setClassSubjects] = useState<Record<string, string[]>>({});
  const [session, setSession] = useState<Session | null>(null);
  const [wizard, setWizard] = useState(false);
  const [editing, setEditing] = useState<Result | null>(null);
  const [view, setView] = useState<Result | null>(null);
  const [del, setDel] = useState<Result | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [cmt, setCmt] = useState<Result | null>(null);
  const [cmtText, setCmtText] = useState('');
  const [cmtBusy, setCmtBusy] = useState(false);
  const [fClass, setFClass] = useState('all');
  const [fTerm, setFTerm] = useState('all');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [classes, sess] = await Promise.all([
        (mode === 'teacher' ? classesService.getByTeacher(user.$id) : classesService.getAll()).catch(() => []),
        sessionsService.getActive().catch(() => null),
      ]);
      setSession(sess);
      setClassSubjects(Object.fromEntries(classes.map((c) => [c.name, c.subjects ?? []])));
      if (mode === 'teacher') {
        const lists = await Promise.all(classes.map((c) => studentsService.getByClass(c.name).catch(() => [] as Student[])));
        setStudents(lists.flat().filter((s, i, a) => a.findIndex((x) => x.$id === s.$id) === i));
      }
      const all = await resultsService.getAll().catch(() => [] as Result[]);
      setResults(mode === 'teacher' ? all.filter((r) => r.createdBy === user.$id) : all);
    } finally { setLoading(false); }
  }, [mode, user.$id]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const classOpts = useMemo(() => [{ label: 'All classes', value: 'all' }, ...Array.from(new Set(results.map((r) => r.class))).map((c) => ({ label: c, value: c }))], [results]);
  const shown = results.filter((r) => (fClass === 'all' || r.class === fClass) && (fTerm === 'all' || r.term === fTerm));

  const toggle = async (r: Result) => {
    try {
      if (r.published) { await resultsService.unpublish(r.$id); toast.success('Result unpublished'); }
      else { await resultsService.publish(r.$id); toast.success('Published — visible to parents'); }
      load();
    } catch (e) { toast.error(errMsg(e, 'Failed to update result')); }
  };
  const pdf = async (r: Result) => {
    setBusy(r.$id);
    try { await downloadResultPdf(r); } catch (e) { toast.error(errMsg(e, 'Failed to generate PDF')); }
    finally { setBusy(null); }
  };
  const openComment = (r: Result) => { setCmt(r); setCmtText(r.principalComment ?? ''); };
  const saveComment = async () => {
    if (!cmt) return;
    setCmtBusy(true);
    try {
      await resultsService.update(cmt.$id, { principalComment: cmtText.trim() });
      toast.success("Head teacher's comment saved");
      setCmt(null);
      load();
    } catch (e) { toast.error(errMsg(e, 'Failed to save comment')); }
    finally { setCmtBusy(false); }
  };
  const remove = async () => {
    if (!del) return;
    try { await resultsService.remove(del.$id); toast.success('Result deleted'); setDel(null); load(); }
    catch (e) { toast.error(errMsg(e, 'Failed to delete')); }
  };

  return (
    <Screen onRefresh={load} refreshing={loading}>
      <PageHeader title="Results" subtitle={session ? `Session: ${session.year}` : 'No active session'}
        right={mode === 'teacher' ? <Button icon="plus" title="Create" small disabled={!session} onPress={() => setWizard(true)} /> : undefined} />
      {mode === 'teacher' && !loading && !session && (
        <Card><EmptyState icon="file-text" title="No active session" description="Ask the administrator to activate an academic session." /></Card>
      )}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Select value={fClass} options={classOpts} onChange={setFClass} /></View>
        <View style={{ flex: 1 }}><Select value={fTerm} onChange={setFTerm} options={[{ label: 'All terms', value: 'all' }, { label: 'First', value: 'First' }, { label: 'Second', value: 'Second' }, { label: 'Third', value: 'Third' }]} /></View>
      </View>
      <Muted>{shown.length} result{shown.length === 1 ? '' : 's'}</Muted>
      {loading && !results.length ? <Loading /> : !shown.length ? (
        <Card><EmptyState icon="file-text" title="No results yet" description={mode === 'teacher' ? 'Tap Create to add your first result.' : 'Teachers have not created any results.'} /></Card>
      ) : shown.map((r) => (
        <Card key={r.$id} onPress={() => setView(r)}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '700', fontSize: 16 }}>{r.studentName}</Text>
              <Muted>{r.class} · {r.term} · {r.resultType} · {r.session}</Muted>
            </View>
            <Badge text={r.published ? 'Published' : 'Draft'} tone={r.published ? 'green' : 'amber'} />
          </View>
          <View style={{ flexDirection: 'row', gap: 16, marginTop: 6 }}>
            {r.averageScore == null && !r.subjects?.length ? (
              // Skills-checklist reports (Pre-School / Kindergarten) are not scored, so there is no average or grade.
              <Muted>Skills checklist report</Muted>
            ) : (<>
              <Text>Avg <Text style={{ fontWeight: '800' }}>{r.averageScore != null ? Number(r.averageScore).toFixed(1) : '—'}</Text></Text>
              <Text>Grade <Text style={{ fontWeight: '800', color: colors.green }}>{r.overallGrade || '—'}</Text></Text>
            </>)}
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 2, marginTop: 4 }}>
            {mode === 'teacher' && <IconButton icon="edit-2" onPress={() => setEditing(r)} />}
            {mode === 'admin' && <IconButton icon="message-square" color={r.principalComment ? colors.green : colors.fg} onPress={() => openComment(r)} />}
            <IconButton icon={r.published ? 'eye-off' : 'globe'} onPress={() => toggle(r)} />
            <IconButton icon={busy === r.$id ? 'loader' : 'download'} onPress={() => pdf(r)} />
            <IconButton icon="trash-2" danger onPress={() => setDel(r)} />
          </View>
        </Card>
      ))}

      {mode === 'teacher' && <ResultWizard visible={wizard || !!editing} editing={editing} onClose={() => { setWizard(false); setEditing(null); }} students={students} session={session} user={user} classSubjects={classSubjects} onSaved={load} />}
      <ResultDetail result={view} onClose={() => setView(null)} onPdf={view ? () => pdf(view) : undefined} pdfBusy={!!view && busy === view.$id} />
      <Sheet visible={!!cmt} onClose={() => setCmt(null)} title="Head teacher's comment"
        subtitle={cmt ? `${cmt.studentName} · ${cmt.class} · ${cmt.term} · ${cmt.resultType}` : ''}
        footer={<Button title="Save comment" icon="check" onPress={saveComment} loading={cmtBusy} />}>
        {cmt?.teacherComment ? <Card style={{ backgroundColor: '#fafafa' }}><Muted>Class teacher's comment</Muted><Text>{cmt.teacherComment}</Text></Card> : null}
        <Input label="Comment" multiline placeholder="Write the head teacher's / principal's remark…" value={cmtText} onChangeText={setCmtText} />
      </Sheet>
      <Confirm visible={!!del} title="Delete result?" message={`This permanently deletes ${del?.studentName}'s ${del?.resultType} result.`} onConfirm={remove} onCancel={() => setDel(null)} />
    </Screen>
  );
}
