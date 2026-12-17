// Run from the project root:  node enable-ads.cjs
// Puts the AdMob package + plugin back and installs a hardened version of the ads code.
// Safe to run more than once.
const fs = require('fs');
const PKG = 'react-native-google-mobile-ads';
const PKG_VERSION = '17.6.0'; // exact pin (no ^) so builds are repeatable
const read = (f) => fs.readFileSync(f, 'utf8');
const write = (f, s) => { fs.mkdirSync(require('path').dirname(f), { recursive: true }); fs.writeFileSync(f, s); };

for (const f of ['app.json', 'package.json']) {
  if (!fs.existsSync(f)) { console.error(`ERROR: ${f} not found. Run this from the folder that contains app.json.`); process.exit(1); }
}

// 1) app.json: AdMob plugin with your Android app ID
const app = JSON.parse(read('app.json'));
app.expo.plugins = (app.expo.plugins || []).filter((p) => (Array.isArray(p) ? p[0] : p) !== PKG);
app.expo.plugins.push([PKG, {
  androidAppId: 'ca-app-pub-6546274917472187~4176118849',
  iosAppId: 'ca-app-pub-3940256099942544~1458002511', // Google sample ID until you create the iOS app in AdMob
  userTrackingUsageDescription: 'This identifier will be used to deliver more relevant ads to you.',
}]);
write('app.json', JSON.stringify(app, null, 2) + '\n');
console.log('app.json: AdMob plugin added');

// 2) package.json: dependency (exact version)
const pkg = JSON.parse(read('package.json'));
pkg.dependencies = pkg.dependencies || {};
pkg.dependencies[PKG] = PKG_VERSION;
pkg.dependencies = Object.fromEntries(Object.entries(pkg.dependencies).sort(([a], [b]) => a.localeCompare(b)));
write('package.json', JSON.stringify(pkg, null, 2) + '\n');
console.log(`package.json: ${PKG}@${PKG_VERSION} added`);

// 3) src/ads/index.ts: native module is loaded only AFTER the backend says ads are on,
//    and ad start-up waits until the app has finished its first screens.
write('src/ads/index.ts', `import Constants from 'expo-constants';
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
`);

// 4) src/ads/AdBanner.tsx: only touches the SDK when ads are on and ready; a banner error can never crash a screen
write('src/ads/AdBanner.tsx', `import { Component, useEffect, useState, type ReactNode } from 'react';
import { Keyboard, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getAdsModule } from './index';
import { useAds } from './config';

class Boundary extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  componentDidCatch() { /* swallow: a broken banner must never take down the screen */ }
  render() { return this.state.bad ? null : this.props.children; }
}

/**
 * Anchored adaptive banner pinned to the bottom of a role's screens.
 * Renders nothing (and never loads the ads SDK) when ads are off, not ready, blocked by consent,
 * in Expo Go, or while the keyboard is open (so it never covers form inputs).
 * In dev builds it always uses Google's TEST unit so you never click your own live ads.
 */
export function AdBanner() {
  const { config, ready } = useAds();
  const insets = useSafeAreaInsets();
  const [kb, setKb] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const a = Keyboard.addListener('keyboardDidShow', () => setKb(true));
    const b = Keyboard.addListener('keyboardDidHide', () => setKb(false));
    return () => { a.remove(); b.remove(); };
  }, []);

  const ads = config.enabled && ready && !failed && !kb ? getAdsModule() : null;
  if (!ads) return <View style={{ height: insets.bottom }} />;
  const { BannerAd, BannerAdSize, TestIds } = ads;
  return (
    <View style={{ alignItems: 'center', backgroundColor: '#FAFAFA', paddingBottom: insets.bottom }}>
      <Boundary>
        <BannerAd
          unitId={__DEV__ ? TestIds.ADAPTIVE_BANNER : config.bannerUnitId}
          size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
          requestOptions={{ requestNonPersonalizedAdsOnly: false }}
          onAdFailedToLoad={() => setFailed(true)}
        />
      </Boundary>
    </View>
  );
}
`);
console.log('src/ads: hardened ads code installed\n\nDone. Now run: npm install');
