import { api } from '../lib/api';
import { Result, Subject, GRADING_SCALE, CAT_GRADING_SCALE, normalizeChecklist } from '../lib/types';
import { networkFirst, clearByPrefix } from '../lib/cache';

interface B {
  id: string; student_id: string; student_name: string; admission_number: string; class: string;
  term: string; session: string; result_type: string; subjects: Subject[];
  total_score?: number; average_score?: number | string; overall_grade?: string; position?: number;
  teacher_comment?: string; principal_comment?: string; published: boolean; pdf_url?: string;
  created_by: string; created_at: string; updated_at?: string;
  attendance?: { opened: number; present: number; absent: number };
  affective_domain?: Record<string, number>; psychomotor_skills?: Record<string, number>;
  house?: string; club?: string; age?: string; extra_data?: Partial<Result> | null;
  _source?: 'sheets_fallback';
}

// Report-sheet extras ride on the backend's `extra_data` JSON blob (see project README).
const EXTRA_KEYS = ['gender', 'dob', 'height', 'weight', 'favColor', 'classSize', 'sessionAverage',
  'gradingScaleVariant', 'checklistDomains'] as const;

function map(r: B): Result {
  const x: any = r.extra_data || {};
  const out: Result = {
    $id: r.id, studentId: r.student_id, studentName: r.student_name, admissionNumber: r.admission_number,
    class: r.class, term: r.term as Result['term'], session: r.session,
    resultType: r.result_type as Result['resultType'], subjects: r.subjects ?? [],
    totalScore: r.total_score,
    averageScore: typeof r.average_score === 'string' ? parseFloat(r.average_score) : r.average_score,
    overallGrade: r.overall_grade, position: r.position, teacherComment: r.teacher_comment,
    principalComment: r.principal_comment, published: r.published, pdfUrl: r.pdf_url,
    createdBy: r.created_by, createdAt: r.created_at, updatedAt: r.updated_at,
    attendance: r.attendance, affectiveDomain: r.affective_domain, psychomotorSkills: r.psychomotor_skills,
    house: r.house, club: r.club, age: r.age,
    storageSource: r._source === 'sheets_fallback' ? 'sheets_fallback' : 'database',
  };
  const anyR = r as any;
  EXTRA_KEYS.forEach((k) => { const v = x[k] ?? anyR[k]; if (v !== undefined && v !== null) (out as any)[k] = v; });
  // Checklist marks are 1-5; older results were saved as E / S / N letters.
  if (out.checklistDomains) out.checklistDomains = normalizeChecklist(out.checklistDomains);
  return out;
}

/** A backend without `extra_data` silently drops the checklist; flag that so the app can say so. */
function flagDropped(out: Result, r: B, sent: Partial<Result>): Result {
  const sentChecklist = !!(sent as any).checklistDomains?.length;
  const x: any = r.extra_data || {}; const anyR = r as any;
  if (sentChecklist && !(x.checklistDomains ?? anyR.checklistDomains)) out.extrasDropped = true;
  return out;
}

export const resultsService = {
  calculateGrade(score: number) {
    // `min`-only match: fractional scores (e.g. 54.5) used to fall between bands and come out as F.
    const g = GRADING_SCALE.find((g) => score >= g.min);
    return g ? { grade: g.grade, remark: g.remark } : { grade: 'F', remark: 'Fail' };
  },
  /** Single CAT (Notes 5 + Assignment 5 + Test 10 = 20) graded on the 0-20 band scale. */
  calculateCATGrade(score: number) {
    const g = CAT_GRADING_SCALE.find((g) => score >= g.min);
    return g ? { grade: g.grade, remark: g.remark } : { grade: 'F', remark: 'Fail' };
  },

  async create(d: Omit<Result, '$id' | 'createdAt' | 'updatedAt'>): Promise<Result> {
    const extra: Record<string, unknown> = {};
    EXTRA_KEYS.forEach((k) => { if ((d as any)[k] !== undefined) extra[k] = (d as any)[k]; });
    const r = await api.post<B>('/results', {
      studentId: d.studentId, studentName: d.studentName, admissionNumber: d.admissionNumber,
      class: d.class, term: d.term, session: d.session, resultType: d.resultType, subjects: d.subjects,
      teacherComment: d.teacherComment, principalComment: d.principalComment, attendance: d.attendance,
      affectiveDomain: d.affectiveDomain, psychomotorSkills: d.psychomotorSkills,
      house: d.house, club: d.club, age: d.age,
      extraData: extra, ...extra,
    });
    await clearByPrefix('results:');
    return flagDropped(map(r), r, d);
  },
  async update(id: string, d: Partial<Result>): Promise<Result> {
    const body: Record<string, unknown> = {};
    // Everything on the result sheet can be corrected: header fields, scores, comments, ratings…
    (['studentName', 'admissionNumber', 'class', 'term', 'session', 'resultType',
      'subjects', 'teacherComment', 'principalComment', 'published', 'attendance', 'affectiveDomain',
      'psychomotorSkills', 'house', 'club', 'age'] as const).forEach((k) => { if (d[k] !== undefined) body[k] = d[k]; });
    // Report-sheet extras (gender, dob, checklists, …) — merged server-side into `extra_data`.
    EXTRA_KEYS.forEach((k) => { if ((d as any)[k] !== undefined) body[k] = (d as any)[k]; });
    const r = await api.patch<B>(`/results/${id}`, body);
    await clearByPrefix('results:');
    return flagDropped(map(r), r, d);
  },
  publish: (id: string) => resultsService.update(id, { published: true }),
  unpublish: (id: string) => resultsService.update(id, { published: false }),
  async remove(id: string) { await api.del(`/results/${id}`); await clearByPrefix('results:'); },

  getByStudent: (sid: string) =>
    networkFirst(`results:student:${sid}`, async () => (await api.get<B[]>(`/results?studentId=${sid}`)).map(map)),
  getByClass: (cls: string, term?: string, session?: string) => {
    let qs = `/results?class=${encodeURIComponent(cls)}`;
    if (term) qs += `&term=${encodeURIComponent(term)}`;
    if (session) qs += `&session=${encodeURIComponent(session)}`;
    return networkFirst(`results:class:${cls}:${term || ''}:${session || ''}`, async () => (await api.get<B[]>(qs)).map(map));
  },
  getAll: () => networkFirst('results:all', async () => (await api.get<B[]>('/results')).map(map)),
};
