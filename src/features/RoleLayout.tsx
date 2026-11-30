
import { Redirect, Stack, Tabs } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../store/auth';
import { UserRole } from '../lib/types';
import { roleColor, colors } from '../theme';
import { BrandedLoading } from '../ui/BrandedLoading';

/** Guards a role's route group (port of web ProtectedRoute) and sets the role-coloured header. */
export function RoleStack({ role, titles }: { role: UserRole; titles: Record<string, string> }) {
  const { user, ready } = useAuth();
  if (!ready) return <BrandedLoading />;
  if (!user) return <Redirect href="/auth/login" />;
  if (user.role !== role) return <Redirect href={`/${user.role}/dashboard` as any} />;
  return (
    <Stack screenOptions={{ headerStyle: { backgroundColor: roleColor[role] }, headerTintColor: '#fff', headerTitleStyle: { fontWeight: '700' } }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      {Object.entries(titles).map(([name, title]) => <Stack.Screen key={name} name={name} options={{ title }} />)}
    </Stack>
  );
}

export interface TabDef { name: string; title: string; icon: keyof typeof Feather.glyphMap }
export function RoleTabs({ role, tabs }: { role: UserRole; tabs: TabDef[] }) {
  return (
    <Tabs screenOptions={{
      headerStyle: { backgroundColor: roleColor[role] }, headerTintColor: '#fff', headerTitleStyle: { fontWeight: '700' },
      tabBarActiveTintColor: roleColor[role], tabBarInactiveTintColor: colors.muted, tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
    }}>
      {tabs.map((t) => (
        <Tabs.Screen key={t.name} name={t.name} options={{ title: t.title, tabBarIcon: ({ color, size }) => <Feather name={t.icon} size={size - 2} color={color as string} /> }} />
      ))}
    </Tabs>
  );
}
