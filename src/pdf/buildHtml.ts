/**
 * HTML result-sheet templates (port of web pdf-generator.tsx, which drew with jsPDF).
 * Five layouts, picked by getReportStyle(): preschool | nursery | primary | standard | midterm.
 * Rendered to a real PDF on-device by expo-print.
 */
import {
  Result, Subject, GRADING_SCALE, AFFECTIVE_TRAITS, PSYCHOMOTOR_SKILLS, RATING_SCALE_NOTES, getReportStyle,
  ChecklistDomain, CHECKLIST_MARK_KEY, buildDefaultChecklist, RatedDomain, NURSERY_RATING_KEY, buildDefaultRatedDomains,
  GRADING_SCALE_VARIANTS, WAEC_GRADING_SCALE, MIDTERM_GRADING_SCALE,
} from '../lib/types';
import { SchoolInfo } from '../services/school';

export interface Signer { name?: string; signature?: string | null }
export interface PdfContext { school: SchoolInfo | null; photo?: string | null; teacher: Signer; principal: Signer }
type Scale = readonly { min: number; max: number; grade: string; remark: string }[];

const esc = (v: unknown): string =>
  String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const s = (v: unknown, fb = '—'): string => (v === null || v === undefined || String(v).trim() === '' ? fb : String(v).trim());
const ord = (n: number) => { const x = ['th', 'st', 'nd', 'rd']; const v = n % 100; return n + (x[(v - 20) % 10] || x[v] || x[0]); };
const pos = (n?: number) => (n ? ord(n) : '—');

const CSS = `
@page{size:A4;margin:8mm}
*{box-sizing:border-box}
body{margin:0;font-family:Helvetica,Arial,sans-serif;color:#161626;font-size:9px;background:#fdfcec}
.page{border:1.5px solid #4a4a4a;padding:8px;background:#fdfcec}
table{border-collapse:collapse;width:100%}
td,th{border:1px solid #e3c2c7;padding:2.5px 4px;vertical-align:middle}
.hdr{display:flex;gap:10px;align-items:stretch;margin-bottom:6px}
.card{background:#eaa7a7;border:1px solid #d58b8b;padding:6px;display:flex;gap:8px;width:36%;min-height:78px}
.photo{width:52px;height:66px;border:1px solid #d58b8b;background:#f3dede;display:flex;align-items:center;justify-content:center;font-size:7px;color:#5a5a6a;overflow:hidden;flex-shrink:0}
.photo img{width:100%;height:100%;object-fit:cover}
.school{flex:1;text-align:right;display:flex;flex-direction:column;justify-content:center}
.school h1{margin:0;font-size:15px;color:#14142b}
.school .m{color:#1f2a7a;font-weight:700;font-size:9px;margin-top:2px}
.school .a{color:#5a5a6a;font-size:7px;margin-top:2px}
.logo{width:60px;height:60px;object-fit:contain;margin-left:8px}
.title{text-align:center;font-weight:800;font-size:11.5px;margin:6px 0 1px}
.sub{text-align:center;font-size:7px;margin-bottom:6px;white-space:pre}
.bar{background:#1f2a7a;color:#fff;font-weight:700;font-size:8px;text-align:center;padding:3px;margin-top:6px}
.pink{background:#f6cdd2;color:#1f2a7a;font-weight:700;text-align:center;padding:3px;font-size:8.5px;border:1px solid #e3c2c7}
.a{background:#fffef4}.b{background:#fff3f4}.cell{background:#fde4e7;text-align:center}
.th th{background:#6d6d6d;color:#fff;font-size:7.5px;text-align:center;border-color:#9a9a9a}
.l{text-align:left}.r{text-align:right}.c{text-align:center}
.row{display:flex;gap:10px;align-items:flex-start}
.col{flex:1;min-width:0}
.k{font-weight:700;color:#1f2a7a}
.sec{background:#1f2a7a;color:#fff;font-weight:700;font-size:9px;padding:3px 6px;margin:6px 0 0}
.remark{border-bottom:1px solid #e3c2c7;min-height:20px;padding:2px 1px;font-size:9px}
.rt{font-weight:700;color:#1f2a7a;font-size:9px;margin-top:6px}
.sig{display:flex;gap:30px;margin-top:10px}
.sig>div{flex:1;text-align:center;font-size:8px}
.sig .box{height:40px;border-bottom:1px solid #444;display:flex;align-items:flex-end;justify-content:center}
.sig img{max-height:38px;max-width:100%}
.sig .stampbox{position:relative;height:64px;display:flex;align-items:center;justify-content:center}
.sig .stampbox svg{position:absolute;left:50%;top:50%;width:62px;height:62px;margin:-31px 0 0 -31px;transform:rotate(-7deg);opacity:.85}
.sig .stampbox img{position:relative;z-index:2;max-height:30px;max-width:90px}
.foot{display:flex;justify-content:space-between;margin-top:10px;font-size:8px}
.cp{text-align:center;color:#5a5a6a;font-size:7px;margin-top:6px;border-top:1px solid #4a4a4a;padding-top:3px}
.tick{color:#1f2a7a;font-weight:800;text-align:center}
.small{font-size:7.5px}
.avoid{page-break-inside:avoid}
`;

// ── Shared blocks ───────────────────────────────────────────────────────────
function header(r: Result, ctx: PdfContext, title: string, sub = true): string {
  const sc = ctx.school;
  const details = [s(r.class), r.admissionNumber ? `Adm. No: ${esc(r.admissionNumber)}` : '', r.dob ? `Date of Birth: ${esc(r.dob)}` : '', r.gender ? esc(r.gender) : '']
    .filter(Boolean).map((d) => `<div style="font-size:7px">${d}</div>`).join('');
  const att = r.attendance ?? { opened: 0, present: 0, absent: 0 };
  const line = [ctx.teacher.name ? `Class Teacher: ${esc(ctx.teacher.name)}` : '',
    `No of Times Opened: ${att.opened ?? 0}`, `No of Times Present: ${att.present ?? 0}`, `No of Times Absent: ${att.absent ?? 0}`]
    .filter(Boolean).join('      ');
  return `
  <div class="hdr">
    <div class="card">
      <div class="photo">${ctx.photo ? `<img src="${ctx.photo}"/>` : 'PHOTO'}</div>
      <div><div style="font-weight:800;font-size:8.5px;margin-bottom:3px">${esc(s(r.studentName).toUpperCase())}</div>${details}</div>
    </div>
    <div class="school">
      <div style="display:flex;justify-content:flex-end;align-items:center">
        <div>
          <h1>${esc((sc?.name || '').toUpperCase())}</h1>
          ${sc?.motto ? `<div class="m">${esc(sc.motto.toUpperCase())}</div>` : ''}
          ${sc?.address ? `<div class="a">${esc(sc.address)}</div>` : ''}
        </div>
        ${sc?.logo || sc?.logoUrl ? `<img class="logo" src="${sc.logo || sc.logoUrl}"/>` : ''}
      </div>
    </div>
  </div>
  <div class="title">${esc(title)}</div>
  ${sub ? `<div class="sub">${esc(line)}</div>` : ''}`;
}

const infoBar = (rows: [string, string][][]) =>
  `<table style="margin-bottom:4px">${rows.map((row) => `<tr>${row.map(([k, v]) => `<td class="a"><span class="k">${esc(k)}</span> ${esc(v)}</td>`).join('')}</tr>`).join('')}</table>`;

const attendanceBox = (r: Result) => {
  const a = r.attendance ?? { opened: 0, present: 0, absent: 0 };
  return `<table><tr><th colspan="2" style="background:#1f2a7a;color:#fff;font-size:8px">Attendance</th></tr>
  ${[['School Days', a.opened], ['Present', a.present], ['Absent', a.absent]].map(([k, v], i) =>
    `<tr class="${i % 2 ? 'b' : 'a'}"><td>${k}</td><td class="r"><b>${v ?? 0}</b></td></tr>`).join('')}</table>`;
};

const summaryBox = (title: string, rows: [string, string][]) =>
  `<table class="avoid"><tr><th colspan="2" class="pink">${esc(title)}</th></tr>${rows.map(([k, v], i) =>
    `<tr class="${i % 2 ? 'b' : 'a'}"><td>${esc(k)}</td><td class="r"><b>${esc(v)}</b></td></tr>`).join('')}</table>`;

const scaleBox = (scale: Scale, title = 'Grading Scale') =>
  `<table class="avoid"><tr><th colspan="2" style="background:#1f2a7a;color:#fff;font-size:8px">${esc(title)}</th></tr>${scale.map((g, i) =>
    `<tr class="${i % 2 ? 'b' : 'a'}"><td class="k" style="width:28px">${g.grade}</td><td>(${g.min}–${g.max}) ${esc(g.remark)}</td></tr>`).join('')}</table>`;

const ratingTable = (title: string, labels: readonly string[], ratings?: Record<string, number>) =>
  `<table class="avoid" style="margin-bottom:6px"><tr><th class="l" style="background:#1f2a7a;color:#fff;font-size:8px">${esc(title)}</th>${[5, 4, 3, 2, 1].map((n) =>
    `<th style="background:#1f2a7a;color:#fff;width:16px">${n}</th>`).join('')}</tr>${labels.map((l, i) =>
    `<tr class="${i % 2 ? 'b' : 'a'}"><td class="small">${esc(l)}</td>${[5, 4, 3, 2, 1].map((n) => `<td class="tick">${ratings?.[l] === n ? '✓' : ''}</td>`).join('')}</tr>`).join('')}</table>`;

const ratingNotes = () =>
  `<div class="bar">Rating Indices</div><div class="a" style="border:1px solid #e3c2c7;padding:3px;font-size:7px">${RATING_SCALE_NOTES.map(esc).join('<br/>')}</div>`;

function gradeAnalysis(subjects: Subject[], scale: readonly { grade: string }[]) {
  const grades = scale.map((g) => g.grade);
  const counts: Record<string, number> = {}; grades.forEach((g) => (counts[g] = 0));
  subjects.forEach((x) => { if (x.grade && counts[x.grade] !== undefined) counts[x.grade]++; });
  return `<table class="avoid" style="margin-top:6px"><tr><th colspan="${grades.length}" style="background:#1f2a7a;color:#fff;font-size:8px">Grade Analysis</th></tr>
  <tr>${grades.map((g) => `<td class="c" style="background:#fff1f2"><b>${g}</b></td>`).join('')}</tr>
  <tr>${grades.map((g) => `<td class="c a">${counts[g]}</td>`).join('')}</tr></table>`;
}

interface Col { h: string; w: number; left?: boolean; ob?: string; get: (x: any, i: number) => string }
function subjectTable(cols: Col[], subjects: Subject[]) {
  const tot = cols.reduce((a, c) => a + c.w, 0);
  const head = `<tr class="th">${cols.map((c) => `<th style="width:${(c.w / tot) * 100}%">${esc(c.h)}</th>`).join('')}</tr>`;
  const ob = cols.some((c) => c.ob) ? `<tr class="a">${cols.map((c, i) => i === 0 ? '<td class="r small"><b><i>MARK OBTAINABLE</i></b></td>' : `<td class="c"><b>${c.ob ?? ''}</b></td>`).join('')}</tr>` : '';
  const rows = subjects.map((x, idx) => `<tr>${cols.map((c, i) =>
    i === 0 ? `<td class="a" style="font-size:8px">${esc(c.get(x, idx).toUpperCase())}</td>` : `<td class="cell ${c.left ? 'l' : ''}">${esc(c.get(x, idx))}</td>`).join('')}</tr>`).join('');
  return `<table style="margin-top:2px">${head}${ob}${rows}</table>`;
}

const comment = (title: string, text: string, name?: string) =>
  `<div class="avoid"><div class="rt">${esc(title)}</div><div class="remark">${esc(s(text, ''))}</div>${name ? `<div class="small k">${esc(name.toUpperCase())}</div>` : ''}</div>`;

const stampSvg = (name?: string) => {
  const t = esc((name || 'SCHOOL').toUpperCase().slice(0, 26));
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><g fill="none" stroke="#2b3f9c" stroke-width="2.4"><circle cx="50" cy="50" r="46"/><circle cx="50" cy="50" r="33" stroke-width="1.2"/></g>
  <defs><path id="stc" d="M50,50 m-39,0 a39,39 0 1,1 78,0 a39,39 0 1,1 -78,0"/></defs>
  <text font-size="9" font-weight="700" fill="#2b3f9c" font-family="Helvetica,Arial,sans-serif" text-anchor="middle"><textPath href="#stc" startOffset="50%">${t}</textPath></text>
  <text x="50" y="54" font-size="9" font-weight="700" fill="#2b3f9c" text-anchor="middle" font-family="Helvetica,Arial,sans-serif">OFFICIAL</text></svg>`;
};

const sigRow = (l: string, ls: Signer, rl: string, rs: Signer, schoolName?: string) => {
  const left = `<div><div class="box">${ls.signature ? `<img src="${ls.signature}"/>` : ''}</div>${esc(l)}</div>`;
  // Principal: school stamp with the signature drawn over it
  const right = `<div><div class="stampbox">${stampSvg(schoolName)}${rs.signature ? `<img src="${rs.signature}"/>` : ''}</div><div style="border-top:1px solid #444;padding-top:2px">${esc(rl)}</div></div>`;
  return `<div class="sig avoid" style="align-items:flex-end">${left}${right}</div>`;
};

const footer = (r: Result, ctx: PdfContext, next?: string) =>
  `<div class="foot"><span>${esc(next || (r.term === 'Third' ? 'Next Session Begins' : 'Next Term Begins'))}: ____________________</span><span>Date: ${new Date().toLocaleDateString()}</span></div>
   <div class="cp">${ctx.school?.name ? esc(ctx.school.name) + ' © ' : ''}${new Date().getFullYear()} • Generated ${new Date().toLocaleDateString()}</div>`;

const sessionAvg = (r: Result) =>
  r.sessionAverage != null ? r.sessionAverage.toFixed(1) + '%' : r.averageScore != null ? r.averageScore.toFixed(1) + '%' : '—';

// ── Preschool ───────────────────────────────────────────────────────────────
function preschool(r: Result, ctx: PdfContext): string {
  const domains: ChecklistDomain[] = r.checklistDomains?.length ? r.checklistDomains : buildDefaultChecklist();
  const personal: [string, string][] = [['Name:', s(r.studentName)], ['Gender:', s(r.gender)], ['Admsn No:', s(r.admissionNumber)], ['D.O.B:', s(r.dob)], ['Age:', s(r.age)], ['Weight:', s(r.weight)], ['Height:', s(r.height)]];
  const cls: [string, string][] = [['Class:', s(r.class)], ['Session:', s(r.session)], ['Class Size:', s(r.classSize)]];
  const dom = (d: ChecklistDomain) => `<table class="avoid" style="margin-bottom:6px"><tr><th class="l pink">${esc(d.title.toUpperCase())}</th>${['E', 'S', 'N'].map((m) => `<th class="pink" style="width:18px">${m}</th>`).join('')}</tr>${d.items.map((it, i) =>
    `<tr class="${i % 2 ? 'b' : 'a'}"><td style="font-size:7px">${esc(it.label)}</td>${['E', 'S', 'N'].map((m) => `<td class="tick">${it.mark === m ? '✓' : ''}</td>`).join('')}</tr>`).join('')}</table>`;
  const left = domains.filter((_, i) => i % 2 === 0).map(dom).join('');
  const right = domains.filter((_, i) => i % 2 === 1).map(dom).join('');
  return `${header(r, ctx, `${s(r.term).toUpperCase()} TERM PUPIL'S PERFORMANCE REPORT`)}
  <div class="row">
    <div class="col" style="flex:1.6"><table><tr><th class="pink" colspan="2">PERSONAL DATA</th></tr>${personal.map(([k, v], i) => `<tr class="${i % 2 ? 'b' : 'a'}"><td><b>${k}</b></td><td>${esc(v)}</td></tr>`).join('')}</table></div>
    <div class="col"><table><tr><th class="pink" colspan="2" style="background:#dce7f5">CLASS DATA</th></tr>${cls.map(([k, v], i) => `<tr class="${i % 2 ? 'b' : 'a'}"><td><b>${k}</b></td><td>${esc(v)}</td></tr>`).join('')}</table><div style="height:4px"></div>${attendanceBox(r)}</div>
  </div>
  <div class="row" style="margin-top:6px"><div class="col">${left}</div><div class="col">${right}</div></div>
  <div class="bar">Grading Key</div><div class="a" style="border:1px solid #e3c2c7;padding:3px;font-size:8px">${Object.entries(CHECKLIST_MARK_KEY).map(([k, v]) => `${k} = ${v}`).join('&nbsp;&nbsp;&nbsp;&nbsp;')}</div>
  ${comment("Class Teacher's Remark", s(r.teacherComment, ''))}${comment("Head Teacher's Remark", s(r.principalComment, ''))}
  ${sigRow("Class Teacher's Signature", ctx.teacher, "Head Teacher's Signature", ctx.principal, ctx.school?.name)}${footer(r, ctx)}`;
}

// ── Nursery ─────────────────────────────────────────────────────────────────
// A SCORED sheet (Notes + Assignment + CAT + Exam per subject) with 4-3-2-1
// development ratings underneath. Deliberately not the Pre-School layout, which
// has no scores and is built around the E / S / N checklist.
function nursery(r: Result, ctx: PdfContext): string {
  const domains: RatedDomain[] = r.ratedDomains?.length ? r.ratedDomains : buildDefaultRatedDomains();
  const sub = r.subjects ?? [];
  const showPrev = r.term !== 'First';
  const caOf = (x: any) => (x.cat1Total != null ? x.cat1Total : (Number(x.notes) || 0) + (Number(x.assignment) || 0) + (Number(x.test) || 0));
  const cols: Col[] = [
    { h: 'Subject', w: 22, get: (x) => s(x.name, 'Subject') },
    { h: 'Notes', w: 7, ob: '10', get: (x) => s(x.notes) },
    { h: 'Assign.', w: 7, ob: '10', get: (x) => s(x.assignment) },
    { h: 'CAT', w: 7, ob: '20', get: (x) => s(x.test) },
    { h: 'C.A.', w: 7, ob: '40', get: (x) => s(caOf(x)) },
    { h: 'Exam', w: 7, ob: '60', get: (x) => s(x.examScore) },
    { h: 'Total', w: 9, ob: '100', get: (x) => (x.obtainable && x.obtainable !== 100 ? `${s(x.score)}/${x.obtainable}` : s(x.score)) },
    { h: 'Grade', w: 7, get: (x) => s(x.grade) },
    { h: 'Remark', w: 13, left: true, get: (x) => s(x.remark) },
  ];
  if (showPrev) cols.splice(7, 0, { h: '1st Term', w: 8, get: (x) => s(x.prevTerm1Total) });
  const obtainable = sub.reduce((a, x: any) => a + (x.obtainable || 100), 0);
  const dom = (d: RatedDomain) => `<table class="avoid" style="margin-bottom:6px"><tr><th class="l" style="background:#1f2a7a;color:#fff;font-size:8px">${esc(d.title.toUpperCase())}</th>${[4, 3, 2, 1].map((n) => `<th style="background:#1f2a7a;color:#fff;width:16px">${n}</th>`).join('')}</tr>${d.items.map((it, i) =>
    `<tr class="${i % 2 ? 'b' : 'a'}"><td style="font-size:7px">${esc(it.label)}</td>${[4, 3, 2, 1].map((n) => `<td class="tick">${it.rating === n ? '✓' : ''}</td>`).join('')}</tr>`).join('')}</table>`;
  const half = Math.ceil(domains.length / 2);
  const posText = r.position ? `${ord(r.position)}${r.classSize ? ` of ${esc(r.classSize)}` : ''}` : 'N/A';
  return `${header(r, ctx, `${s(r.term).toUpperCase()} TERM NURSERY PROGRESS REPORT`)}
  <div class="row"><div class="col" style="flex:2.6">${infoBar([
    [['Session:', s(r.session)], ['Age:', s(r.age)], ['Gender:', s(r.gender)]],
    [['D.O.B:', s(r.dob)], ['Height:', s(r.height)], ['Weight:', s(r.weight)]],
  ])}</div><div class="col">${attendanceBox(r)}</div></div>
  <div class="sec">ACADEMIC PERFORMANCE</div>${subjectTable(cols, sub)}${gradeAnalysis(sub, GRADING_SCALE)}
  <div class="sec">DEVELOPMENT &amp; SOCIAL SKILLS</div>
  <div class="row" style="margin-top:4px"><div class="col">${domains.slice(0, half).map(dom).join('')}</div><div class="col">${domains.slice(half).map(dom).join('')}</div></div>
  <div class="row" style="margin-top:6px"><div class="col">${summaryBox('Performance Summary', [
    ['Total Obtained', s(r.totalScore, '0')], ['Total Obtainable', String(obtainable)],
    ['% Average', r.averageScore != null ? r.averageScore.toFixed(1) + '%' : '—'], ['Grade', s(r.overallGrade)],
    ['Remark', s(GRADING_SCALE.find((g) => g.grade === r.overallGrade)?.remark)], ['Position in Class', posText]])}</div>
  <div class="col">${scaleBox(GRADING_SCALE, 'Grade Scale')}</div></div>
  <div class="bar">Development Rating Key</div><div class="a" style="border:1px solid #e3c2c7;padding:3px;font-size:8px">${NURSERY_RATING_KEY.map(esc).join('&nbsp;&nbsp;&nbsp;&nbsp;')}</div>
  ${comment("Class Teacher's Remark", s(r.teacherComment, ''), ctx.teacher.name)}${comment("Head Teacher's Remark", s(r.principalComment, ''), ctx.principal.name)}
  ${sigRow("Class Teacher's Signature", ctx.teacher, "Head Teacher's Signature", ctx.principal, ctx.school?.name)}${footer(r, ctx)}`;
}

// ── Primary ─────────────────────────────────────────────────────────────────
function primary(r: Result, ctx: PdfContext): string {
  const sub = r.subjects ?? [];
  const cols: Col[] = [
    { h: 'Subject', w: 22, get: (x) => s(x.name, 'Subject') },
    { h: 'C.A.', w: 8, get: (x) => s(x.cat1Total) }, { h: 'Exam', w: 8, get: (x) => s(x.examScore) },
    { h: `${r.term} Term`, w: 10, get: (x) => s(x.score) },
  ];
  if (r.term === 'Third') { cols.push({ h: '2nd Term', w: 9, get: (x) => s(x.prevTerm2Total) }, { h: '1st Term', w: 9, get: (x) => s(x.prevTerm1Total) }); }
  else if (r.term === 'Second') cols.push({ h: '1st Term', w: 9, get: (x) => s(x.prevTerm1Total) });
  cols.push({ h: 'Grade', w: 8, get: (x) => s(x.grade) }, { h: 'Subj Pos.', w: 9, get: (x) => pos(x.subjectPosition) },
    { h: 'Remark', w: 13, left: true, get: (x) => s(x.remark) }, { h: 'Class Avg', w: 8, get: (x) => s(x.classAvg) });
  return `${header(r, ctx, `${s(r.term).toUpperCase()} TERM PUPIL'S PERFORMANCE REPORT`)}
  <div class="row"><div class="col" style="flex:2.6">${infoBar([[['Session:', s(r.session)], ['Age:', s(r.age)]], [['Ht/Wt:', `${s(r.height, '-')} / ${s(r.weight, '-')}`], ['Fav. Colour:', s(r.favColor)]]])}</div><div class="col">${attendanceBox(r)}</div></div>
  <div class="row"><div class="col" style="flex:1.7">${subjectTable(cols, sub)}${gradeAnalysis(sub, WAEC_GRADING_SCALE)}${ratingNotes()}</div>
  <div class="col">${ratingTable('Affective Domain', AFFECTIVE_TRAITS, r.affectiveDomain)}${ratingTable('Psychomotor Skills', PSYCHOMOTOR_SKILLS, r.psychomotorSkills)}</div></div>
  <div class="row" style="margin-top:6px"><div class="col">${summaryBox('Performance Summary', [
    ['Total Obtained', s(r.totalScore, '0')], ['Total Obtainable', String(sub.length * 100)],
    ['% Average', r.averageScore != null ? r.averageScore.toFixed(1) + '%' : '—'], ['Session Average', sessionAvg(r)],
    ['Grade', s(r.overallGrade)], ['Position in Class', r.position ? ord(r.position) : 'N/A']])}</div>
  <div class="col">${scaleBox(WAEC_GRADING_SCALE, 'Grade Scale')}</div></div>
  ${comment("Class Teacher's Remark", s(r.teacherComment, ''))}${comment("Head Teacher's Remark", s(r.principalComment, ''))}
  ${sigRow("Class Teacher's Signature", ctx.teacher, "Head Teacher's Signature", ctx.principal, ctx.school?.name)}${footer(r, ctx)}`;
}

// ── Standard (JSS / SS) ─────────────────────────────────────────────────────
function standard(r: Result, ctx: PdfContext): string {
  const sub = r.subjects ?? [];
  const scale: Scale = r.gradingScaleVariant && GRADING_SCALE_VARIANTS[r.gradingScaleVariant] ? GRADING_SCALE_VARIANTS[r.gradingScaleVariant] : WAEC_GRADING_SCALE;
  const breakdown = sub.some((x: any) => x.notes != null && (x.notes || x.assignment || x.test));
  const detailed = sub.some((x: any) => x.classMin != null || x.classMax != null || x.classAvg != null);
  const cols: Col[] = [{ h: 'Subject', w: 20, get: (x) => s(x.name, 'Subject') }];
  if (breakdown) cols.push({ h: '1st', w: 6, get: (x) => s(x.notes) }, { h: '2nd', w: 6, get: (x) => s(x.assignment) }, { h: '3rd', w: 6, get: (x) => s(x.test) });
  else cols.push({ h: 'C.A.', w: 9, get: (x) => s((x.cat1Total ?? 0) + (x.cat2Total ?? 0) || x.cat1Total) });
  cols.push({ h: 'Exam', w: 9, get: (x) => s(x.examScore) }, { h: 'Total', w: 8, get: (x) => s(x.score) });
  if (r.term === 'Third') {
    cols.push({ h: '2nd Term', w: 8, get: (x) => s(x.prevTerm2Total) }, { h: '1st Term', w: 8, get: (x) => s(x.prevTerm1Total) },
      { h: 'Cum. Avg', w: 8, get: (x) => { const v = [x.score, x.prevTerm1Total, x.prevTerm2Total].filter((n) => typeof n === 'number'); return v.length ? (v.reduce((a: number, b: number) => a + b, 0) / v.length).toFixed(1) : '—'; } });
  } else if (r.term === 'Second') cols.push({ h: '1st Term', w: 9, get: (x) => s(x.prevTerm1Total) });
  cols.push({ h: 'Grade', w: 7, get: (x) => s(x.grade) }, { h: 'Position', w: 8, get: (x) => pos(x.subjectPosition) });
  if (detailed) cols.push({ h: 'Cls Min', w: 7, get: (x) => s(x.classMin) }, { h: 'Cls Max', w: 7, get: (x) => s(x.classMax) }, { h: 'Cls Avg', w: 7, get: (x) => s(x.classAvg) });
  else cols.push({ h: 'Remark', w: 14, left: true, get: (x) => s(x.remark) });
  return `${header(r, ctx, `${s(r.term).toUpperCase()} TERM STUDENT'S PERFORMANCE REPORT`)}
  <div class="row"><div class="col" style="flex:2.4">${infoBar([[['Session:', s(r.session)], ['Age:', s(r.age)]], [['Ht/Wt:', `${s(r.height, '-')} / ${s(r.weight, '-')}`], ['Fav. Colour:', s(r.favColor)]], [['Club/Society:', s(r.club)], ['House:', s(r.house)]]])}</div><div class="col">${attendanceBox(r)}</div></div>
  <div class="sec">ACADEMIC</div>${subjectTable(cols, sub)}
  <div class="row" style="margin-top:6px"><div class="col" style="flex:1.6">${summaryBox('Performance Summary', [
    ['Total Obtainable', String(sub.length * 100)], ['Total Obtained', s(r.totalScore, '0')], ['Total Subjects', String(sub.length)],
    ['Average %', r.averageScore != null ? r.averageScore.toFixed(1) + '%' : '—'], ['Overall Grade', s(r.overallGrade)], ['Position in Class', r.position ? ord(r.position) : 'N/A']])}${gradeAnalysis(sub, scale)}</div>
  <div class="col">${ratingTable('Affective Domain', AFFECTIVE_TRAITS, r.affectiveDomain)}${ratingTable('Psychomotor Domain', PSYCHOMOTOR_SKILLS, r.psychomotorSkills)}</div></div>
  <div class="row" style="margin-top:6px"><div class="col">${scaleBox(scale, 'Grade Scale')}</div><div class="col">${ratingNotes()}</div></div>
  ${comment("Teacher's Remark", s(r.teacherComment, ''), ctx.teacher.name)}${comment("Principal's Remark", s(r.principalComment, ''), ctx.principal.name)}
  ${sigRow("Teacher's Signature", ctx.teacher, "Principal's Signature", ctx.principal, ctx.school?.name)}${footer(r, ctx)}`;
}

// ── Midterm ─────────────────────────────────────────────────────────────────
function midterm(r: Result, ctx: PdfContext): string {
  const sub = r.subjects ?? [];
  const cols: Col[] = [
    { h: 'Subject', w: 30, get: (x) => s(x.name, 'Subject') },
    { h: 'First Test', w: 7, ob: '10', get: (x) => s(x.midtermCA1) }, { h: 'Second Test', w: 7, ob: '10', get: (x) => s(x.midtermCA2) },
    { h: 'Total Score', w: 7, get: (x) => s(x.score) }, { h: 'Total Obtainable', w: 7, get: () => '20' },
    { h: 'Percentage', w: 8, get: (x) => (x.score != null ? `${((x.score / 20) * 100).toFixed(1)}%` : '—') },
    { h: 'Grade', w: 6, get: (x) => s(x.grade) }, { h: 'Position', w: 7, get: (x) => pos(x.subjectPosition) },
    { h: 'Lowest', w: 7, get: (x) => s(x.classMin) }, { h: 'Class Average', w: 7, get: (x) => (x.classAvg != null ? Number(x.classAvg).toFixed(1) : '—') },
    { h: 'Highest', w: 7, get: (x) => s(x.classMax) },
  ];
  const total = r.totalScore ?? sub.reduce((a, x) => a + (x.score ?? 0), 0);
  const avgs = sub.map((x: any) => x.classAvg).filter((v: any) => typeof v === 'number');
  const items: [string, string][] = [
    ['Total Obtainable', String(sub.length * 20)], ['Total Score', String(total)],
    ['Student Average', sub.length ? (total / sub.length).toFixed(2) : '—'],
    ['Class Average', avgs.length ? (avgs.reduce((a: number, b: number) => a + b, 0) / avgs.length).toFixed(2) : '—'],
  ];
  if (r.position) items.push(['Position', ord(r.position)]);
  return `${header(r, ctx, `MID ${s(r.term).toUpperCase()} TERM ${s(r.session)} SESSION REPORT`)}
  <div class="sec">ACADEMIC</div>${subjectTable(cols, sub)}
  <div style="margin-top:8px;font-size:9px">${items.map(([k, v]) => `<span class="k">${esc(k)}:</span> <b>${esc(v)}</b>&nbsp;&nbsp;&nbsp;&nbsp;`).join('')}</div>
  <div class="small" style="margin-top:4px"><b class="k">Grade Legend:</b> ${MIDTERM_GRADING_SCALE.map((g) => `${g.grade} (${g.min}-${g.max})`).join(',&nbsp; ')}</div>
  ${comment("Class Teacher's Remark", s(r.teacherComment, ''), ctx.teacher.name)}${comment("Principal's Remark", s(r.principalComment, ''), ctx.principal.name)}
  ${sigRow("Class Teacher's Signature", ctx.teacher, "Principal's Signature & Stamp", ctx.principal, ctx.school?.name)}${footer(r, ctx, 'Next School Begins')}`;
}

export function buildReportHtml(result: Result, ctx: PdfContext): string {
  const style = getReportStyle(result.class, result.resultType);
  const body = { preschool, nursery, primary, standard, midterm }[style](result, ctx);
  return `<!DOCTYPE html><html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/><style>${CSS}</style></head><body><div class="page">${body}</div></body></html>`;
}
