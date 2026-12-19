
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Redirect, Stack, Tabs } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../store/auth';
import { UserRole } from '../lib/types';
import { roleColor, colors } from '../theme';
import { BrandedLoading } from '../ui/BrandedLoading';
import { AdBanner } from '../ads/AdBanner';

/**
 * Set to true when the <AdBanner/> is switched back on. The banner sits BELOW the
 * tab bar and supplies the bottom safe-area inset itself, so the tab bar must not
 * add it a second time. While ads are off (the current state), the tab bar adds
 * the inset so it clears the Android navigation bar / iOS home indicator.
 */
const ADS_IN_LAYOUT = false;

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
      {/* Bottom banner (supplies the bottom safe-area padding when ADS_IN_LAYOUT is true). */}
      {ADS_IN_LAYOUT && <AdBanner />}
    </View>
  );
}

export interface TabDef { name: string; title: string; icon: keyof typeof Feather.glyphMap }
export function RoleTabs({ role, tabs }: { role: UserRole; tabs: TabDef[] }) {
  // On Android (edge-to-edge, 3-button or gesture nav) and iPhones with a home
  // indicator the system bar draws OVER the bottom of the app. Without this inset
  // the tab labels/icons end up underneath it.
  const insets = useSafeAreaInsets();
  const bottomInset = ADS_IN_LAYOUT ? 0 : insets.bottom;
  return (
    <Tabs screenOptions={{
      headerStyle: { backgroundColor: roleColor[role] }, headerTintColor: '#fff', headerTitleStyle: { fontWeight: '700' },
      tabBarActiveTintColor: roleColor[role], tabBarInactiveTintColor: colors.muted, tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      // Base height 56 + the device's bottom inset, with the inset also added as padding so the
      // icons/labels sit ABOVE the system navigation bar instead of under it.
      tabBarStyle: { height: 56 + bottomInset, paddingBottom: 6 + bottomInset, paddingTop: 4 },
      tabBarHideOnKeyboard: true,
    }}>
      {tabs.map((t) => (
        <Tabs.Screen key={t.name} name={t.name} options={{ title: t.title, tabBarIcon: ({ color, size }) => <Feather name={t.icon} size={size - 2} color={color as string} /> }} />
      ))}
    </Tabs>
  );
}
