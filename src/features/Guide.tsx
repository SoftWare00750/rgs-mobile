import { Text } from 'react-native';
import { Card, CardTitle, Muted, Screen } from '../ui';

const SECTIONS: { title: string; steps: string[] }[] = [
  { title: 'How the system works', steps: [
    'Admin prepares the school: School Settings, an academic Session and Classes.',
    'Admin generates 6-digit Auth Codes for teachers and parents.',
    'Teachers and parents register with their code.',
    'Admin or Teacher adds each student (unique admission number, class, parent).',
    'Teacher creates a result: Student → Scores → Report → Comments. It saves as a Draft.',
    'Teacher publishes it — parents can then see it. It can be unpublished any time.',
    'Teachers/Admins download the PDF result sheet and share it.' ] },
  { title: 'Result types', steps: [
    'CAT 1 / CAT 2: Notes (5) + Assignment (5) + Test (10) = 20.',
    'Examination: CAT 1 + CAT 2 (40) + Exam (60) = 100. Nursery/Primary use a single C.A. (40).',
    'Midterm: 1st C.A. (10) + 2nd C.A. (10), graded as a percentage.',
    'Pre-School uses an E / S / N skills checklist instead of scores.' ] },
  { title: 'For parents', steps: [
    'Register with the Parent code from the school.',
    'Check My Wards — children added by the school appear automatically.',
    'Open Results, pick a ward, and filter by session or term.' ] },
];
export default function Guide() {
  return (
    <Screen>
      {SECTIONS.map((s) => (
        <Card key={s.title} style={{ gap: 8 }}>
          <CardTitle>{s.title}</CardTitle>
          {s.steps.map((t, i) => <Text key={i} style={{ lineHeight: 20 }}><Text style={{ fontWeight: '800' }}>{i + 1}. </Text>{t}</Text>)}
        </Card>
      ))}
      <Muted style={{ textAlign: 'center' }}>RGS is a product of TD Soft.</Muted>
    </Screen>
  );
}
