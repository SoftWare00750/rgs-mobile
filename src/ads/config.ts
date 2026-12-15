import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { create } from 'zustand';
import { API_URL } from '../config';
import { APP_VERSION } from '../lib/appInfo';

const CACHE_KEY = 'rgs_ads_config_v1';

export interface AdsConfig { enabled: boolean; bannerUnitId: string }
const OFF: AdsConfig = { enabled: false, bannerUnitId: '' };

/** `ready` flips to true only after consent is handled and the Mobile Ads SDK is initialised. */
export const useAds = create<{ config: AdsConfig; ready: boolean; setConfig: (c: AdsConfig) => void; setReady: (r: boolean) => void }>((set) => ({
  config: OFF, ready: false,
  setConfig: (config) => set({ config }),
  setReady: (ready) => set({ ready }),
}));

const platform = Platform.OS === 'ios' ? 'ios' : 'android';

function parse(raw: any): AdsConfig {
  const id = raw?.ads?.banner?.[platform];
  return { enabled: !!raw?.ads?.enabled && typeof id === 'string' && id.length > 0, bannerUnitId: id || '' };
}

/** Remote config from the backend, cached so ads still work if the (sleepy) server is slow. */
export async function loadAdsConfig(): Promise<AdsConfig> {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    const res = await fetch(`${API_URL}/app-config`, {
      signal: ctrl.signal,
      headers: { Accept: 'application/json', 'X-App-Version': APP_VERSION, 'X-App-Platform': platform },
    });
    clearTimeout(timer);
    if (res.ok) {
      const raw = await res.json();
      AsyncStorage.setItem(CACHE_KEY, JSON.stringify(raw)).catch(() => {});
      return parse(raw);
    }
  } catch { /* fall through to cache */ }
  try {
    const cached = await AsyncStorage.getItem(CACHE_KEY);
    if (cached) return parse(JSON.parse(cached));
  } catch { /* ignore */ }
  return OFF;
}
