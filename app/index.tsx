import { Image, ImageBackground, Pressable, ScrollView, Text, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../src/store/auth';
import { Button, Icon, IconName, Loading } from '../src/ui';

const FEATURES: { icon: IconName; label: string }[] = [
  { icon: 'users', label: 'Multi-role access' }, { icon: 'file-text', label: 'PDF result sheets' },
  { icon: 'award', label: 'Auto grading' }, { icon: 'book-open', label: 'Nursery → SS 3' },
];

export default function Index() {
  const { user, ready } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  if (!ready) return <Loading />;
  if (user) return <Redirect href={`/${user.role}/dashboard` as any} />;

  return (
    <View style={{ flex: 1, backgroundColor: '#0f172a' }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 24, paddingTop: insets.top + 32, paddingBottom: insets.bottom + 24, justifyContent: 'space-between', gap: 32 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Image source={require('../assets/logo.png')} style={{ width: 44, height: 44, borderRadius: 12 }} />
          <Text style={{ color: '#fff', fontWeight: '700', fontSize: 17 }}>Result Generation System</Text>
        </View>
        <View style={{ gap: 14 }}>
          <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 12, fontWeight: '700', letterSpacing: 2 }}>NIGERIAN SCHOOLS PLATFORM</Text>
          <Text style={{ color: '#fff', fontSize: 40, fontWeight: '800', lineHeight: 44 }}>Modern result management</Text>
          <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 17, lineHeight: 25 }}>
            Create, publish and share academic results from Nursery through Senior Secondary — right from your phone.
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 8 }}>
            {FEATURES.map((f) => (
              <View key={f.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(255,255,255,0.08)', borderColor: 'rgba(255,255,255,0.15)', borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 }}>
                <Icon name={f.icon} size={15} color="rgba(255,255,255,0.65)" /><Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 13, fontWeight: '500' }}>{f.label}</Text>
              </View>
            ))}
          </View>
        </View>
        <View style={{ gap: 10 }}>
          <Button
  full
  title="Sign in (Teacher / Parent)"
  onPress={() => router.push('/auth/login')}
  style={{ backgroundColor: '#16010100' }}
  textStyle={{ color: 'rgba(255, 255, 255, 0)' }}
/>
          <Button full variant="outline" title="Create an account" onPress={() => router.push('/auth/register')} />
          <Pressable onPress={() => router.push('/auth/admin')} style={{ alignItems: 'center', padding: 12 }}>
            <Text style={{ color: 'rgba(255,255,255,0.45)', fontWeight: '600' }}>Admin / School Owner portal →</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/plans')} style={{ alignItems: 'center' }}>
            <Text style={{ color: 'rgba(255,255,255,0.45)', fontSize: 13 }}>View pricing</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}
