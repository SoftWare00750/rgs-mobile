import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Redirect, Stack, Tabs } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../store/auth';
import { UserRole } from '../lib/types';
import { roleColor, colors } from '../theme';
import { BrandedLoading } from '../ui/BrandedLoading';
import { AdBanner } from '../ads/AdBanner';

/** Guards a role's route group (port of web ProtectedRoute) and sets the role-coloured header. */
export function RoleStack({ role, titles }: { role: UserRole; titles: Record<string, string> }) {
  const { user, ready } = useAuth();
  if (!ready) return <BrandedLoading />;
  if (!user) return <Redirect href="/auth/login" />;
  if (user.role !== role) return <Redirect href={`/${user.role}/dashboard` as any} />;
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>
        <Stack screenOptions={{ headerStyle: { backgroundColor: roleColor[role] }, headerTintColor: '#fff', headerTitleStyle: { fontWeight: '700' } }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          {Object.entries(titles).map(([name, title]) => <Stack.Screen key={name} name={name} options={{ title }} />)}
        </Stack>
      </View>
      {/* Bottom banner (also supplies the bottom safe-area padding — see RoleTabs tabBarStyle). */}
      {/* <AdBanner /> */}
    </View>
  );
}

export interface TabDef { name: string; title: string; icon: keyof typeof Feather.glyphMap }
export function RoleTabs({ role, tabs }: { role: UserRole; tabs: TabDef[] }) {
  // Android is edge-to-edge (SDK 53+), so the system navigation bar (3-button or gesture) draws OVER the app.
  // The tab bar must add the bottom inset itself, otherwise the nav bar covers it.
  const insets = useSafeAreaInsets();
  const TAB_CONTENT_HEIGHT = 56;
  return (
    <Tabs screenOptions={{
      headerStyle: { backgroundColor: roleColor[role] }, headerTintColor: '#fff', headerTitleStyle: { fontWeight: '700' },
      tabBarActiveTintColor: roleColor[role], tabBarInactiveTintColor: colors.muted, tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      // Tab bar owns the bottom safe-area inset. If <AdBanner/> is re-enabled below the tabs, remove its own
      // insets.bottom padding (AdBanner.tsx) so the inset isn't applied twice.
      tabBarStyle: { height: TAB_CONTENT_HEIGHT + insets.bottom, paddingBottom: insets.bottom + 6, paddingTop: 4 },
    }}>
      {tabs.map((t) => (
        <Tabs.Screen key={t.name} name={t.name} options={{ title: t.title, tabBarIcon: ({ color, size }) => <Feather name={t.icon} size={size - 2} color={color as string} /> }} />
      ))}
    </Tabs>
  );
}