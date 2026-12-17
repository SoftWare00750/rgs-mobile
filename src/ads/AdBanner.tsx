import { useEffect, useState } from 'react';
import { Keyboard, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getAdsModule } from './index';
import { useAds } from './config';

/**
 * Anchored adaptive banner pinned to the bottom of a role's screens.
 * Renders nothing when ads are off, not ready, blocked by consent, in Expo Go,
 * or while the keyboard is open (so it never covers form inputs).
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

  const ads = getAdsModule();
  if (!ads || !config.enabled || !ready || failed || kb) return <View style={{ height: insets.bottom }} />;
  const { BannerAd, BannerAdSize, TestIds } = ads;
  return (
    <View style={{ alignItems: 'center', backgroundColor: '#FAFAFA', paddingBottom: insets.bottom }}>
      <BannerAd
        unitId={__DEV__ ? TestIds.ADAPTIVE_BANNER : config.bannerUnitId}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        requestOptions={{ requestNonPersonalizedAdsOnly: false }}
        onAdFailedToLoad={() => setFailed(true)}
      />
    </View>
  );
}
