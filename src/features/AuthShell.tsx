import { ReactNode } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Muted, Screen, Icon } from '../ui';

export function AuthShell({ title, subtitle, children, back = true }: { title: string; subtitle?: string; children: ReactNode; back?: boolean }) {
  const router = useRouter();
  return (
    <Screen bottomExtra={24}>
      <View style={{ height: 24 }} />
      {back && (
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }} hitSlop={8}>
          <Icon name="arrow-left" size={16} /><Text style={{ fontWeight: '500' }}>Back</Text>
        </Pressable>
      )}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Image source={require('../../assets/logo.png')} style={{ width: 40, height: 40, borderRadius: 10 }} />
        <Text style={{ fontWeight: '700', fontSize: 16 }}>Result Generation System</Text>
      </View>
      <View style={{ gap: 4 }}>
        <Text style={{ fontSize: 30, fontWeight: '800', letterSpacing: -0.5 }}>{title}</Text>
        {subtitle ? <Muted>{subtitle}</Muted> : null}
      </View>
      {children}
    </Screen>
  );
}
