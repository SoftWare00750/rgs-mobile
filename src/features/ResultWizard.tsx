/**
 * Create/edit-result wizard (port of web teacher/results dialog).
 * Pass `editing` to open an existing result for correction instead of creating a new one.
 * Steps: 1 Student → 2 Scores → 3 Report → 4 Comments. The scores/report steps
 * adapt to the class level via getReportStyle() — see README.
 */
import { useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { Button, Card, CardTitle, Field, Input, KV, Muted, NumInput, Opt, Segmented, Select, Sheet, toast, Icon } from '../ui';
import { colors } from '../theme';
import { RatingTable, ChecklistEditor, RatedDomainEditor } from './RatingEditors';
import { resultsService } from '../services/results';
import {
  Student, Result, Term, ResultType, Session, User, AFFECTIVE_TRAITS, PSYCHOMOTOR_SKILLS, HOUSE_OPTIONS, CLUB_OPTIONS,
  buildDefaultRatings, getSubjectsByCategory, getReportStyle, ReportStyle, ChecklistDomain, buildDefaultChecklist,
  RatedDomain, buildDefaultRatedDomains, GradingScaleVariant, scoreNurserySubject, NURSERY_MAX, MIDTERM_GRADING_SCALE, calculateGradeWithScale,
} from '../lib/types';

interface Sub {
  name: string; notes: number; assignment: number; test: number; cat1Total: number; cat2Total: number;
  examScore: number; midtermCA1: number; midtermCA2: number; score: number; grade: string; remark: string;
  obtainable?: number;
}
const emptySub = (name: string): Sub => ({ name, notes: 0, assignment: 0, test: 0, cat1Total: 0, cat2Total: 0, examScore: 0, midtermCA1: 0, midtermCA2: 0, score: 0, grade: '', remark: '' });
type NumField = 'notes' | 'assignment' | 'test' | 'cat1Total' | 'cat2Total' | 'examScore' | 'midtermCA1' | 'midtermCA2';

const initialForm = {
  term: 'First' as Term, resultType: 'CAT1' as ResultType, teacherComment: '', principalComment: '',
  house: '', club: '', age: '', gender: '', dob: '', height: '', weight: '', favColor: '', classSize: '',
  gradingScaleVariant: 'waec' as GradingScaleVariant,
};
const opts = (a: readonly string[]): Opt[] => a.map((x) => ({ label: x, value: x }));

/** Recompute total/grade/remark for a subject under the active result type. */
function rescore(s: Sub, type: ResultType, direct = false, nursery = false): Sub {
  const o = { ...s };
  if (nursery && type !== 'Midterm') {
    // Nursery: Notes (10) + Assignment (10) + CAT (20) = C.A. (40), plus Exam (60).
    const n = scoreNurserySubject(o, type);
    o.cat1Total = n.cat1Total; o.score = n.score; o.obtainable = n.obtainable; o.grade = n.grade; o.remark = n.remark;
  } else if (type === 'Midterm') {
    o.score = Math.min(20, o.midtermCA1 + o.midtermCA2);
    const g = calculateGradeWithScale((o.score / 20) * 100, MIDTERM_GRADING_SCALE);
    o.grade = g.grade; o.remark = g.remark;
  } else if (type === 'Examination') {
    o.score = Math.min(100, o.cat1Total + o.cat2Total + o.examScore);
    const g = resultsService.calculateGrade(o.score); o.grade = g.grade; o.remark = g.remark;
  } else if (direct) {
    // Nursery/Primary CAT: one test out of 40 (stored in cat1Total), graded as a percentage.
    o.score = Math.min(40, o.cat1Total);
    const g = resultsService.calculateGrade((o.score / 40) * 100); o.grade = g.grade; o.remark = g.remark;
  } else {
    o.score = Math.min(20, o.notes + o.assignment + o.test);
    const g = resultsService.calculateCATGrade(o.score); o.grade = g.grade; o.remark = g.remark;
  }
  return o;
}

export function ResultWizard({ visible, onClose, students, session, user, classSubjects, onSaved, editing }: {
  visible: boolean; onClose: () => void; students: Student[]; session: Session | null; user: User;
  classSubjects: Record<string, string[]>; onSaved: () => void; editing?: Result | null;
}) {
  const [step, setStep] = useState('student');
  const [saving, setSaving] = useState(false);
  const [student, setStudent] = useState<Student | null>(null);
  const [f, setF] = useState(initialForm);
  const [att, setAtt] = useState({ opened: 140, present: 0, absent: 0 });
  const [aff, setAff] = useState<Record<string, number>>(buildDefaultRatings(AFFECTIVE_TRAITS));
  const [psy, setPsy] = useState<Record<string, number>>(buildDefaultRatings(PSYCHOMOTOR_SKILLS));
  const [subs, setSubs] = useState<Sub[]>([]);
  const [checklist, setChecklist] = useState<ChecklistDomain[]>(buildDefaultChecklist());
  const [rated, setRated] = useState<RatedDomain[]>(buildDefaultRatedDomains());
  const [newSub, setNewSub] = useState('');
  // Header fields that can be corrected when editing an existing result.
  const [hd, setHd] = useState({ studentName: '', admissionNumber: '', class: '' });

  const style: ReportStyle = getReportStyle(editing ? hd.class : student?.class || '', f.resultType);
  const isMid = f.resultType === 'Midterm';
  const checklistOnly = style === 'preschool' && !isMid;
  const nur = style === 'nursery' && !isMid; // Nursery: Notes + Assignment + CAT + Exam on one row
  const caStyle = style === 'primary'; // Primary: single C.A. (40) + Exam (60)

  const reset = () => {
    setStep('student'); setStudent(null); setF(initialForm); setAtt({ opened: 140, present: 0, absent: 0 });
    setAff(buildDefaultRatings(AFFECTIVE_TRAITS)); setPsy(buildDefaultRatings(PSYCHOMOTOR_SKILLS));
    setSubs([]); setChecklist(buildDefaultChecklist()); setRated(buildDefaultRatedDomains()); setNewSub('');
    setHd({ studentName: '', admissionNumber: '', class: '' });
  };
  useEffect(() => { if (!visible) reset(); }, [visible]);

  // Pre-fill every field from the result being edited.
  useEffect(() => {
    if (!visible || !editing) return;
    const r = editing;
    // The student may no longer be in the teacher's class list — fall back to a stand-in built from the result.
    setStudent(students.find((x) => x.$id === r.studentId)
      ?? ({ $id: r.studentId, name: r.studentName, admissionNumber: r.admissionNumber, class: r.class, parentId: '', createdAt: r.createdAt } as Student));
    setHd({ studentName: r.studentName, admissionNumber: r.admissionNumber, class: r.class });
    setF({
      term: r.term, resultType: r.resultType, teacherComment: r.teacherComment ?? '', principalComment: r.principalComment ?? '',
      house: r.house ?? '', club: r.club ?? '', age: r.age ?? '', gender: r.gender ?? '', dob: r.dob ?? '', height: r.height ?? '',
      weight: r.weight ?? '', favColor: r.favColor ?? '', classSize: r.classSize ?? '', gradingScaleVariant: r.gradingScaleVariant ?? 'waec',
    });
    setAtt({ opened: r.attendance?.opened ?? 0, present: r.attendance?.present ?? 0, absent: r.attendance?.absent ?? 0 });
    setAff({ ...buildDefaultRatings(AFFECTIVE_TRAITS), ...(r.affectiveDomain ?? {}) });
    setPsy({ ...buildDefaultRatings(PSYCHOMOTOR_SKILLS), ...(r.psychomotorSkills ?? {}) });
    const rs = getReportStyle(r.class, r.resultType);
    const direct = rs === 'primary' && (r.resultType === 'CAT1' || r.resultType === 'CAT2');
    const isNur = rs === 'nursery' && r.resultType !== 'Midterm';
    // Older Nursery/Primary CATs used Notes+Assignment+Test; carry the saved total into the single 40-mark test.
    setSubs((r.subjects ?? []).map((x) => {
      const s = { ...emptySub(x.name), ...x } as Sub;
      if (direct && !s.cat1Total && s.score) s.cat1Total = Math.min(40, s.score);
      return isNur ? rescore(s, r.resultType, false, true) : s;
    }));
    setChecklist(r.checklistDomains?.length ? r.checklistDomains : buildDefaultChecklist());
    setRated(r.ratedDomains?.length ? r.ratedDomains : buildDefaultRatedDomains());
    setStep('student');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, editing]);

  const pickStudent = (id: string) => {
    const st = students.find((x) => x.$id === id); if (!st) return;
    setStudent(st);
    const names = classSubjects[st.class]?.length ? classSubjects[st.class] : getSubjectsByCategory(st.class);
    const stStyle = getReportStyle(st.class, f.resultType);
    setSubs(names.map((n) => rescore(emptySub(n), f.resultType, stStyle === 'primary', stStyle === 'nursery')));
  };
  const changeType = (t: ResultType) => { setF((x) => ({ ...x, resultType: t })); setSubs((p) => p.map((s) => rescore(s, t, caStyle, style === 'nursery' && t !== 'Midterm'))); };

  const max: Record<NumField, number> = { notes: nur ? NURSERY_MAX.notes : 5, assignment: nur ? NURSERY_MAX.assignment : 5, test: nur ? NURSERY_MAX.test : 10, cat1Total: caStyle ? 40 : 20, cat2Total: 20, examScore: 60, midtermCA1: 10, midtermCA2: 10 };
  const setScore = (i: number, field: NumField, raw: string) => {
    const val = Math.min(max[field], Math.max(0, parseFloat(raw) || 0));
    setSubs((p) => p.map((s, j) => (j === i ? rescore({ ...s, [field]: val }, f.resultType, caStyle, nur) : s)));
  };
  const addSub = () => {
    const n = newSub.trim();
    if (!n) return toast.error('Enter a subject name');
    if (subs.some((s) => s.name.toLowerCase() === n.toLowerCase())) return toast.error('Subject already added');
    setSubs([...subs, rescore(emptySub(n), f.resultType, caStyle, nur)]); setNewSub('');
  };

  const total = subs.reduce((a, s) => a + (s.score || 0), 0);
  // Nursery rows can have different maximums (40 for CAT-only, 100 with an exam), so average their percentages.
  const avg = !subs.length ? 0 : nur && subs.every((s) => (s.obtainable ?? 0) > 0)
    ? subs.reduce((a, s) => a + ((s.score || 0) / (s.obtainable as number)) * 100, 0) / subs.length
    : total / subs.length;

  const fields: { key: NumField; label: string; max: number }[] = useMemo(() => {
    if (isMid) return [{ key: 'midtermCA1', label: '1st C.A.', max: 10 }, { key: 'midtermCA2', label: '2nd C.A.', max: 10 }];
    if (nur) return [{ key: 'notes', label: 'Notes', max: NURSERY_MAX.notes }, { key: 'assignment', label: 'Assign.', max: NURSERY_MAX.assignment }, { key: 'test', label: 'CAT', max: NURSERY_MAX.test }, { key: 'examScore', label: 'Exam', max: NURSERY_MAX.examScore }];
    if (f.resultType === 'Examination')
      return caStyle ? [{ key: 'cat1Total', label: 'C.A.', max: 40 }, { key: 'examScore', label: 'Exam', max: 60 }]
        : [{ key: 'cat1Total', label: 'CAT 1', max: 20 }, { key: 'cat2Total', label: 'CAT 2', max: 20 }, { key: 'examScore', label: 'Exam', max: 60 }];
    if (caStyle) return [{ key: 'cat1Total', label: 'Test', max: 40 }];
    return [{ key: 'notes', label: 'Notes', max: 5 }, { key: 'assignment', label: 'Assign.', max: 5 }, { key: 'test', label: 'Test', max: 10 }];
  }, [isMid, f.resultType, caStyle, nur]);

  const hint = nur ? (f.resultType === 'Examination'
      ? 'Nursery term result: Notes (10) + Assignment (10) + CAT (20) = C.A. (40), plus Exam (60). Total = 100.'
      : 'Nursery: Notes (10) + Assignment (10) + CAT (20) = 40. Type the Exam score (max 60) once exams are written — the total then becomes out of 100.')
    : isMid ? 'Enter 1st C.A. (max 10) + 2nd C.A. (max 10). Total = 20, graded as a percentage.'
    : f.resultType === 'Examination'
      ? caStyle ? 'C.A. (max 40) + Exam (max 60). Total = 100.' : 'CAT 1 (max 20) + CAT 2 (max 20) + Exam (max 60). Total = 100.'
      : caStyle ? `${f.resultType === 'CAT1' ? 'CAT 1' : 'CAT 2'}: one test score out of 40. Total = 40.`
      : `${f.resultType === 'CAT1' ? 'CAT 1' : 'CAT 2'}: Notes (5) + Assignment (5) + Test (10). Total = 20.`;

  const save = async () => {
    if (!student || (!editing && !session)) return toast.error('Select a student and ensure an active session exists');
    if (editing && !(hd.studentName.trim() && hd.admissionNumber.trim() && hd.class.trim()))
      return toast.error('Student name, admission number and class cannot be empty');
    if (!checklistOnly && !subs.length) return toast.error('Add at least one subject');
    setSaving(true);
    let totalScore = 0, averageScore = 0, overallGrade = '';
    if (!checklistOnly) {
      totalScore = total;
      if (isMid) { averageScore = subs.length ? (total / (subs.length * 20)) * 100 : 0; overallGrade = calculateGradeWithScale(averageScore, MIDTERM_GRADING_SCALE).grade; }
      else { averageScore = avg; overallGrade = resultsService.calculateGrade(avg).grade; }
    }
    if (editing) {
      try {
        await resultsService.update(editing.$id, {
          studentName: hd.studentName.trim(), admissionNumber: hd.admissionNumber.trim(), class: hd.class.trim(),
          term: f.term, resultType: f.resultType, subjects: checklistOnly ? [] : subs,
          teacherComment: f.teacherComment, attendance: att,
          affectiveDomain: style === 'nursery' || checklistOnly ? undefined : aff,
          psychomotorSkills: style === 'nursery' || checklistOnly ? undefined : psy,
          house: f.house, club: f.club, age: f.age, gender: f.gender, dob: f.dob, height: f.height, weight: f.weight,
          favColor: f.favColor, classSize: f.classSize,
          gradingScaleVariant: style === 'standard' ? f.gradingScaleVariant : undefined,
          checklistDomains: checklistOnly ? checklist : undefined,
          ratedDomains: style === 'nursery' && !isMid ? rated : undefined,
        });
        toast.success('Result updated');
        onSaved(); onClose();
      } catch (e: any) { toast.error(e.message || 'Failed to update result'); }
      finally { setSaving(false); }
      return;
    }
    if (!session) { setSaving(false); return toast.error('Ensure an active session exists'); }

    try {
      const saved = await resultsService.create({
        studentId: student.$id, studentName: student.name, admissionNumber: student.admissionNumber, class: student.class,
        term: f.term, session: session.year, resultType: f.resultType, subjects: checklistOnly ? [] : subs,
        totalScore, averageScore, overallGrade, teacherComment: f.teacherComment,
        published: false, createdBy: user.$id, attendance: att,
        affectiveDomain: style === 'nursery' || checklistOnly ? undefined : aff,
        psychomotorSkills: style === 'nursery' || checklistOnly ? undefined : psy,
        house: f.house, club: f.club, age: f.age, gender: f.gender, dob: f.dob, height: f.height, weight: f.weight,
        favColor: f.favColor, classSize: f.classSize,
        gradingScaleVariant: style === 'standard' ? f.gradingScaleVariant : undefined,
        checklistDomains: checklistOnly ? checklist : undefined,
        ratedDomains: style === 'nursery' && !isMid ? rated : undefined,
      });
      if (saved.storageSource === 'sheets_fallback') toast.warning('Result saved to backup storage — the main database is full. It will still show up everywhere as normal.');
      else toast.success('Result saved as draft');
      onSaved(); onClose();
    } catch (e: any) { toast.error(e.message || 'Failed to save result'); }
    finally { setSaving(false); }
  };

  const nextBtn = (to: string, label: string) => <Button title={label} onPress={() => setStep(to)} full />;
  const steps: Opt[] = [{ label: '1 Student', value: 'student' }, { label: '2 Scores', value: 'scores' }, { label: '3 Report', value: 'report' }, { label: '4 Notes', value: 'comments' }];

  return (
    <Sheet visible={visible} onClose={onClose} full title={editing ? 'Edit Result' : 'Create New Result'} subtitle={`Session: ${editing?.session ?? session?.year ?? '—'}`}>
      <Segmented value={step} options={steps} onChange={(v) => { if (v === 'student' || student) setStep(v); }} />

      {step === 'student' && (
        <View style={{ gap: 14 }}>
          {editing?.published && (
            <Card style={{ backgroundColor: '#fffbeb', borderColor: '#fcd34d' }}>
              <Text style={{ color: '#78350f', fontSize: 13 }}>
                <Icon name="alert-triangle" size={13} color="#78350f" /> This result is <Text style={{ fontWeight: '800' }}>published</Text>. Parents will see your corrections as soon as you save.
              </Text>
            </Card>
          )}
          {editing ? (<>
            <Input label="Student name" required value={hd.studentName} onChangeText={(v) => setHd({ ...hd, studentName: v })} />
            <Input label="Admission number" required value={hd.admissionNumber} onChangeText={(v) => setHd({ ...hd, admissionNumber: v })} />
            <Select label="Class" required value={hd.class} onChange={(v) => setHd({ ...hd, class: v })}
              options={Array.from(new Set([editing.class, ...Object.keys(classSubjects)])).map((c) => ({ label: c, value: c }))} />
          </>) : (
            <Select label="Student" required value={student?.$id || ''} onChange={pickStudent}
              options={students.map((s) => ({ label: `${s.name} (${s.admissionNumber}) — ${s.class}`, value: s.$id }))} placeholder="Choose a student" />
          )}
          {student && (<>
            <Select label="Term" required value={f.term} onChange={(v) => setF({ ...f, term: v as Term })} options={[{ label: 'First Term', value: 'First' }, { label: 'Second Term', value: 'Second' }, { label: 'Third Term', value: 'Third' }]} />
            <Select label="Result Type" required value={f.resultType} onChange={(v) => changeType(v as ResultType)}
              options={[{ label: 'CAT 1', value: 'CAT1' }, { label: 'CAT 2', value: 'CAT2' }, { label: 'Examination (Term Result)', value: 'Examination' }, { label: 'Midterm', value: 'Midterm' }]} />
            <Input label="Age" placeholder={style === 'nursery' || style === 'preschool' ? "e.g. 4 yrs 2 mths" : "e.g. 12yrs 5'"} value={f.age} onChangeText={(v) => setF({ ...f, age: v })} />
            {/* House & Club are only printed on Primary / JSS / SS sheets. */}
            {style !== 'nursery' && style !== 'preschool' && (<>
              <Select label="House" value={f.house} onChange={(v) => setF({ ...f, house: v })} options={opts(HOUSE_OPTIONS)} />
              <Select label="Club / Society" value={f.club} onChange={(v) => setF({ ...f, club: v })} options={opts(CLUB_OPTIONS)} />
            </>)}
            <Select label="Gender" value={f.gender} onChange={(v) => setF({ ...f, gender: v })} options={opts(['Male', 'Female'])} />
            <Input label="Date of Birth" placeholder="YYYY-MM-DD" value={f.dob} onChangeText={(v) => setF({ ...f, dob: v })} />
            {(style === 'preschool' || style === 'nursery') && <Input label="Class Size" keyboardType="number-pad" placeholder="e.g. 10" value={f.classSize} onChangeText={(v) => setF({ ...f, classSize: v })} />}
            {(style === 'preschool' || style === 'nursery' || style === 'primary' || style === 'standard') && (<>
              <Input label="Height" placeholder="e.g. 76.0 cm" value={f.height} onChangeText={(v) => setF({ ...f, height: v })} />
              <Input label="Weight" placeholder="e.g. 25.0 kg" value={f.weight} onChangeText={(v) => setF({ ...f, weight: v })} />
            </>)}
            {style === 'nursery' && !isMid && <Card style={{ backgroundColor: '#fff7ed', borderColor: '#fed7aa' }}><Muted style={{ fontSize: 12 }}>Nursery report: scores per subject (Notes, Assignment, CAT and Exam) plus 4-3-2-1 development ratings — no E / S / N checklist.</Muted></Card>}
            {(style === 'primary' || style === 'standard') && <Input label="Favourite Colour" placeholder="e.g. Lilac" value={f.favColor} onChangeText={(v) => setF({ ...f, favColor: v })} />}
            {style === 'standard' && !isMid && (
              <Select label="Grading Scale" value={f.gradingScaleVariant} onChange={(v) => setF({ ...f, gradingScaleVariant: v as GradingScaleVariant })}
                options={[{ label: 'Standard (A–F)', value: 'waec' }, { label: 'Genius Scale (A1–F9)', value: 'genius' }]} />
            )}
            {nextBtn('scores', checklistOnly ? 'Next: Skills Checklist →' : 'Next: Enter Scores →')}
          </>)}
        </View>
      )}

      {step === 'scores' && (checklistOnly ? (
        <View style={{ gap: 14 }}>
          <Muted>Tap E (Excellent), S (Satisfactory) or N (Needs Improvement) for each skill.</Muted>
          <ChecklistEditor domains={checklist} onChange={setChecklist} />
          {nextBtn('report', 'Next: Report Details →')}
        </View>
      ) : (
        <View style={{ gap: 12 }}>
          <Card style={{ backgroundColor: '#fafafa' }}>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
              <View style={{ flex: 1 }}><Input label="Add subject" placeholder="e.g. Basic Science" value={newSub} onChangeText={setNewSub} onSubmitEditing={addSub} /></View>
              <Button variant="secondary" icon="plus" title="Add" onPress={addSub} />
            </View>
          </Card>
          <Muted style={{ fontSize: 12 }}>{hint}</Muted>
          {subs.map((s, i) => (
            <Card key={`${s.name}-${i}`}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={{ fontWeight: '700', flex: 1 }}>{s.name}</Text>
                <Button small variant="ghost" icon="x" onPress={() => setSubs(subs.filter((_, j) => j !== i))} />
              </View>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {fields.map((fl) => (
                  <View key={fl.key} style={{ flex: 1 }}>
                    <NumInput label={`${fl.label} /${fl.max}`} value={s[fl.key] ? String(s[fl.key]) : ''} onChangeText={(v) => setScore(i, fl.key, v)} style={{ textAlign: 'center' }} />
                  </View>
                ))}
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6, backgroundColor: '#f6f6f6', borderRadius: 8, padding: 8 }}>
                <Text>Total: <Text style={{ fontWeight: '800' }}>{s.score}</Text></Text>
                <Text>Grade: <Text style={{ fontWeight: '800', color: colors.green }}>{s.grade || '—'}</Text></Text>
                <Text style={{ color: colors.muted }}>{s.remark || '—'}</Text>
              </View>
            </Card>
          ))}
          <Card style={{ backgroundColor: colors.greenSoft, borderColor: '#bbf7d0' }}>
            <KV k="Total cumulative" v={total} bold /><KV k="Average" v={`${avg.toFixed(1)}${isMid ? '' : '%'}`} bold /><KV k="Subjects" v={subs.length} bold />
          </Card>
          {nextBtn('report', 'Next: Report Details →')}
        </View>
      ))}

      {step === 'report' && (
        <View style={{ gap: 14 }}>
          <Field label="Attendance summary" />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {([['opened', 'School opened'], ['present', 'Present'], ['absent', 'Absent']] as const).map(([k, l]) => (
              <View key={k} style={{ flex: 1 }}><Input label={l} keyboardType="number-pad" value={att[k] ? String(att[k]) : ''} onChangeText={(v) => setAtt({ ...att, [k]: Math.max(0, parseInt(v) || 0) })} /></View>
            ))}
          </View>
          {att.opened > 0 && <Muted style={{ fontSize: 12 }}>Attendance rate: {((att.present / att.opened) * 100).toFixed(1)}%</Muted>}
          {style === 'nursery' && !isMid ? <RatedDomainEditor domains={rated} onChange={setRated} />
            : checklistOnly ? <Muted>Pre-school reports don't use Affective/Psychomotor ratings.</Muted>
            : (<>
              <RatingTable title="Affective Domain" labels={AFFECTIVE_TRAITS} values={aff} onChange={(l, v) => setAff((a) => ({ ...a, [l]: v }))} />
              <RatingTable title="Psychomotor Skills" labels={PSYCHOMOTOR_SKILLS} values={psy} onChange={(l, v) => setPsy((a) => ({ ...a, [l]: v }))} />
            </>)}
          {nextBtn('comments', 'Next: Comments →')}
        </View>
      )}

      {step === 'comments' && (
        <View style={{ gap: 14 }}>
          <Input label="Class teacher's comment" multiline placeholder="Write a comment about the student's performance…" value={f.teacherComment} onChangeText={(v) => setF({ ...f, teacherComment: v })} />
          <Card style={{ backgroundColor: '#fafafa' }}>
            <CardTitle>Head teacher's comment</CardTitle>
            <Text style={{ color: colors.muted }}>{f.principalComment || 'To be added by the head teacher / administrator after you save this result.'}</Text>
          </Card>
          <Card style={{ backgroundColor: '#fafafa' }}>
            <KV k="Student" v={(editing ? hd.studentName : student?.name) || '—'} /><KV k="Class" v={(editing ? hd.class : student?.class) || '—'} />
            <KV k="Type" v={`${f.term} term · ${f.resultType}`} />
            {!checklistOnly && <KV k="Average" v={`${avg.toFixed(1)}${isMid ? '' : '%'}`} bold />}
          </Card>
          <Button title={editing ? 'Save changes' : 'Save result'} icon="save" onPress={save} loading={saving} full />
          <Muted style={{ fontSize: 12 }}><Icon name="info" size={12} /> {editing
            ? 'Totals, grade and class positions are recalculated automatically.'
            : 'Saved as a draft — publish it from the list to make it visible to parents.'}</Muted>
        </View>
      )}
    </Sheet>
  );
}
