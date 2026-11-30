import { useEffect } from 'react';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ToastHost } from '../src/ui/toast';
import { useAuth } from '../src/store/auth';
import { authService } from '../src/services/auth';
import { loadToken, setUnauthorizedHandler } from '../src/lib/api';

export default function RootLayout() {
  const router = useRouter();
  const { setUser, setReady } = useAuth();

  useEffect(() => {
    // A 401 from any request means the session expired → sign out and return to login.
    setUnauthorizedHandler(async () => {
      if (!useAuth.getState().user) return;
      await authService.logout();
      setUser(null);
      router.replace('/auth/login');
    });
    (async () => {
      await loadToken();
      try { setUser(await authService.getCurrentUser()); } catch { /* offline: stay signed out until next launch */ }
      setReady(true);
    })();
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false }} />
      <ToastHost />
    </SafeAreaProvider>
  );
}
