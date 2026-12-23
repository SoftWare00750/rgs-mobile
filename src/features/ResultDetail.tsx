import { Text, View } from 'react-native';
import { Badge, Card, CardTitle, KV, Muted, Sheet, Button } from '../ui';
import { Result, getReportStyle, CHECKLIST_MARKS, CHECKLIST_MARK_KEY } from '../lib/types';
import { getOrdinalSuffix } from '../lib/utils';
import { colors } from '../theme';

export function ResultDetail({ result, onClose, onPdf, pdfBusy }: { result: Result | null; onClose: () => void; onPdf?: () => void; pdfBusy?: boolean }) {
  const r = result;
  const style = r ? getReportStyle(r.class, r.resultType) : 'standard';
  const mid = r?.resultType === 'Midterm';
  return (
    <Sheet visible={!!r} onClose={onClose} full title={r?.studentName ?? ''} subtitle={r ? `${r.class} · ${r.term} Term · ${r.session} · ${r.resultType}` : ''}
      footer={onPdf ? <Button title="Download PDF" icon="download" onPress={onPdf} loading={pdfBusy} /> : undefined}>
      {r && (<>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Badge text={r.published ? 'Published' : 'Draft'} tone={r.published ? 'green' : 'amber'} />
          <Badge text={r.admissionNumber} />
          {r.position ? <Badge text={`Position ${getOrdinalSuffix(r.position)}`} tone="blue" /> : null}
        </View>

        {r.subjects?.length ? (
          <Card>
            <CardTitle>Subjects</CardTitle>
            <View style={{ flexDirection: 'row', paddingVertical: 6, borderBottomWidth: 1, borderColor: colors.border }}>
              <Text style={{ flex: 3, fontWeight: '700', fontSize: 12 }}>Subject</Text>
              <Text style={{ flex: 1, fontWeight: '700', fontSize: 12, textAlign: 'center' }}>{mid ? '/20' : 'Score'}</Text>
              <Text style={{ flex: 1, fontWeight: '700', fontSize: 12, textAlign: 'center' }}>Grade</Text>
              <Text style={{ flex: 2, fontWeight: '700', fontSize: 12 }}>Remark</Text>
            </View>
            {r.subjects.map((s, i) => (
              <View key={i} style={{ flexDirection: 'row', paddingVertical: 7, borderBottomWidth: i === r.subjects.length - 1 ? 0 : 0.5, borderColor: colors.border }}>
                <Text style={{ flex: 3, fontSize: 13 }}>{s.name}</Text>
                <Text style={{ flex: 1, textAlign: 'center', fontWeight: '600' }}>{s.obtainable && s.obtainable !== 100 && !mid ? `${s.score}/${s.obtainable}` : s.score}</Text>
                <Text style={{ flex: 1, textAlign: 'center', fontWeight: '800', color: colors.green }}>{s.grade || '—'}</Text>
                <Text style={{ flex: 2, fontSize: 12, color: colors.muted }}>{s.remark || '—'}</Text>
              </View>
            ))}
          </Card>
        ) : r.checklistDomains?.length ? (
          // Pre-School / Kindergarten: the report is the 1-5 skills checklist, not scores.
          <>
            {r.checklistDomains.map((d) => (
              <Card key={d.title}>
                <CardTitle>{d.title}</CardTitle>
                {d.items.map((it, i) => (
                  <View key={it.label} style={{ flexDirection: 'row', paddingVertical: 6, borderBottomWidth: i === d.items.length - 1 ? 0 : 0.5, borderColor: colors.border }}>
                    <Text style={{ flex: 1, fontSize: 13 }}>{it.label}</Text>
                    <Text style={{ width: 28, textAlign: 'center', fontWeight: '800', color: colors.green }}>{it.mark}</Text>
                  </View>
                ))}
              </Card>
            ))}
            <Muted style={{ fontSize: 12 }}>{[...CHECKLIST_MARKS].reverse().map((k) => `${k} = ${CHECKLIST_MARK_KEY[k]}`).join('  ·  ')}</Muted>
          </>
        ) : style === 'preschool' ? <Card><Muted>Pre-school skills checklist (scored 1–5) — download the PDF for the full report.</Muted></Card> : null}

        {r.subjects?.length ? (
          <Card>
            <KV k="Total score" v={r.totalScore ?? '—'} bold />
            <KV k="Average" v={r.averageScore != null ? `${Number(r.averageScore).toFixed(1)}${mid ? '' : '%'}` : '—'} bold />
            <KV k="Overall grade" v={r.overallGrade || '—'} bold />
          </Card>
        ) : null}

        {r.attendance ? (
          <Card><CardTitle>Attendance</CardTitle>
            <KV k="School opened" v={r.attendance.opened} /><KV k="Present" v={r.attendance.present} /><KV k="Absent" v={r.attendance.absent} />
          </Card>
        ) : null}

        {r.teacherComment ? <Card><CardTitle>Teacher's comment</CardTitle><Text>{r.teacherComment}</Text></Card> : null}
        {r.principalComment ? <Card><CardTitle>Principal's comment</CardTitle><Text>{r.principalComment}</Text></Card> : null}
      </>)}
    </Sheet>
  );
}
