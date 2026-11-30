import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../lib/api';
import { SCHOOL_KEY } from '../lib/people';

export interface SchoolInfo { name: string; address?: string; motto?: string; logo?: string; logoUrl?: string }
interface B { name: string; address?: string; motto?: string; logo_url?: string }

export async function getSchoolInfoLocal(): Promise<SchoolInfo | null> {
  try { const r = await AsyncStorage.getItem(SCHOOL_KEY); return r ? JSON.parse(r) : null; } catch { return null; }
}
const setLocal = (i: SchoolInfo) => AsyncStorage.setItem(SCHOOL_KEY, JSON.stringify(i)).catch(() => {});

function map(s: B): SchoolInfo {
  const isData = typeof s.logo_url === 'string' && s.logo_url.startsWith('data:');
  return {
    name: s.name, address: s.address ?? undefined, motto: s.motto ?? undefined,
    logo: isData ? s.logo_url : undefined, logoUrl: isData ? undefined : s.logo_url ?? undefined,
  };
}

export const schoolService = {
  async get(): Promise<SchoolInfo | null> {
    try {
      const s = await api.get<B | null>('/school');
      if (!s) return null;
      const info = map(s);
      const local = await getSchoolInfoLocal();
      if (!info.logo && !info.logoUrl && local?.logo && local.name === info.name) info.logo = local.logo;
      await setLocal(info);
      return info;
    } catch { return getSchoolInfoLocal(); }
  },
  async save(info: SchoolInfo): Promise<SchoolInfo> {
    await setLocal(info);
    const saved = map(await api.put<B>('/school', {
      name: info.name, address: info.address, motto: info.motto, logoUrl: info.logo || info.logoUrl || null,
    }));
    if (!saved.logo) saved.logo = info.logo;
    await setLocal(saved);
    return saved;
  },
};
