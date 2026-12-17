import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { loadAdsConfig, useAds } from './config';

/**
 * The AdMob SDK is native code: it does not exist in Expo Go or on web, so it is
 * required lazily and only in a real (development/production) build.
 */
export function getAdsModule(): typeof import('react-native-google-mobile-ads') | null {
  if (Platform.OS === 'web' || Constants.appOwnership === 'expo') return null;
  try { return require('react-native-google-mobile-ads'); } catch { return null; }
}

let started = false;

/** Call once at app start. Fetches remote config → asks for consent (GDPR/UMP) → initialises the SDK. */
export async function initAds(): Promise<void> {
  if (started) return;
  started = true;
  try {
    const ads = getAdsModule();
    if (!ads) return;
    const config = await loadAdsConfig();
    useAds.getState().setConfig(config);
    if (!config.enabled) return;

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
