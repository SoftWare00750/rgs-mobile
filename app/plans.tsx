import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Card, Muted, PageHeader, Screen, Icon } from '../src/ui';
import { PLAN_BASE_PRICE, PLAN_LABELS, PLAN_TRIAL_LIMITS, PlanKey } from '../src/services/payments';
import { naira } from '../src/lib/utils';

const FEATURES = ['Unlimited result sheets', 'All class levels: Pre-School → SS 3', 'PDF report cards with logo & signatures', 'Teacher, parent & admin portals', 'Secure cloud backup'];

export default function Plans() {
  const router = useRouter();
  return (
    <Screen>
      <View style={{ height: 36 }} />
      <PageHeader title="Pricing" subtitle="Per student, per term. Rates reduce as students increase past 10." />
      {(Object.keys(PLAN_LABELS) as PlanKey[]).map((p) => (
        <Card key={p} style={{ gap: 8 }}>
          <Text style={{ fontWeight: '800', fontSize: 18 }}>{PLAN_LABELS[p]}</Text>
          <Text style={{ fontSize: 30, fontWeight: '900' }}>{naira(PLAN_BASE_PRICE[p])}<Text style={{ fontSize: 14, fontWeight: '500' }}> / student</Text></Text>
          <Muted>Free trial for up to {PLAN_TRIAL_LIMITS[p]} students — payment details required at signup.</Muted>
          {FEATURES.map((x) => <View key={x} style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><Icon name="check" size={14} color="#059669" /><Text style={{ fontSize: 13 }}>{x}</Text></View>)}
          <Button full title="Start free trial" onPress={() => router.push({ pathname: '/auth/register', params: { role: 'admin', plan: p } })} style={{ marginTop: 8 }} />
        </Card>
      ))}
      <Button full variant="outline" title="Back" onPress={() => router.back()} />
    </Screen>
  );
}
