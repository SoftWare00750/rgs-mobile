import { useEffect } from 'react';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import { ToastHost } from '../src/ui/toast';
import { useAuth } from '../src/store/auth';
import { authService } from '../src/services/auth';
import { loadToken, setUnauthorizedHandler } from '../src/lib/api';
import { initAds } from '../src/ads';

// Keep the native splash visible until <BrandedLoading/> has rendered (it hides the splash itself).
SplashScreen.preventAutoHideAsync().catch(() => {});

// Shortest time the loading screen stays up, so a fast start doesn't flash. Set to 0 to disable.
const MIN_LOADING_MS = 1200;

export default function RootLayout() {
  const router = useRouter();
  const { setUser, setReady } = useAuth();

  //useEffect(() => { initAds(); }, []); // fire-and-forget: never blocks startup

  useEffect(() => {
    // A 401 from any request means the session expired → sign out and return to login.
    setUnauthorizedHandler(async () => {
      if (!useAuth.getState().user) return;
      await authService.logout();
      setUser(null);
      router.replace('/auth/login');
    });
    (async () => {
      const minDelay = new Promise((r) => setTimeout(r, MIN_LOADING_MS));
      await loadToken();
      try { setUser(await authService.getCurrentUser()); } catch { /* offline: stay signed out until next launch */ }
      await minDelay;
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
