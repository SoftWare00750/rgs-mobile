/**
 * Offline read-cache (replaces the web's WebCrypto-encrypted secureCache).
 * Reads are network-first; every success refreshes the cache and any failure
 * falls back to the last synced copy. Everything is wiped on logout.
 * Stored in the app sandbox via AsyncStorage (OS-level file encryption applies).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

const P = 'rgs_cache:';

export async function setCached(key: string, value: unknown) {
  try { await AsyncStorage.setItem(P + key, JSON.stringify(value)); } catch { /* optional */ }
}
export async function getCached<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(P + key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch { return null; }
}
export async function clearByPrefix(prefix: string) {
  try {
    const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(P + prefix));
    if (keys.length) await AsyncStorage.multiRemove(keys);
  } catch { /* ignore */ }
}
export const clearAllCache = () => clearByPrefix('');

/** Network-first with offline fallback. */
export async function networkFirst<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
  try {
    const fresh = await fetcher();
    await setCached(key, fresh);
    return fresh;
  } catch (err) {
    const cached = await getCached<T>(key);
    if (cached) return cached;
    throw err;
  }
}
