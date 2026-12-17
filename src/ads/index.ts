import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { loadAdsConfig, useAds } from './config';

let cached: any | undefined;

/**
 * The AdMob SDK is native code: it does not exist in Expo Go or on web, so it is
 * required lazily (only when ads are actually switched on) and never at app start.
 */
export function getAdsModule(): typeof import('react-native-google-mobile-ads') | null {
  if (Platform.OS === 'web' || Constants.appOwnership === 'expo') return null;
  if (cached !== undefined) return cached;
  try { cached = require('react-native-google-mobile-ads'); } catch { cached = null; }
  return cached;
}

let started = false;

/** Call once at app start. Waits a few seconds → fetches remote config → consent (UMP) → initialises the SDK. */
export async function initAds(): Promise<void> {
  if (started) return;
  started = true;
  try {
    // Never compete with the first render: give the app a few seconds to settle before touching ads.
    await new Promise<void>((resolve) => setTimeout(resolve, 3000));

    const config = await loadAdsConfig();
    useAds.getState().setConfig(config);
    if (!config.enabled) return; // ads off on the backend: the SDK module is never even loaded

    const ads = getAdsModule();
    if (!ads) return;

    // Consent form only appears where required (EEA/UK/etc.); elsewhere this resolves immediately.
    try { await ads.AdsConsent.gatherConsent(); } catch { /* keep going; getConsentInfo decides */ }
    const info = await ads.AdsConsent.getConsentInfo().catch(() => null);
    if (info && !info.canRequestAds) return;

    await ads.default().setRequestConfiguration({ maxAdContentRating: ads.MaxAdContentRating.G });
    await ads.default().initialize();
    useAds.getState().setReady(true);
  } catch (e) {
    if (__DEV__) console.warn('[ads] init failed', e);
  }
}
