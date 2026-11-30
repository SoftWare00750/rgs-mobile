/**
 * Small on-device directory of users (name / role / signature) so the PDF
 * generator can print teacher + principal names and signatures synchronously.
 * Port of the web's rgs_signatures / rgs_users local stores.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Person { id: string; name: string; role?: string; signature?: string }
const KEY = 'rgs_people';
const SCHOOL_KEY = 'rgs_school_info';

export async function rememberPeople(list: Person[]) {
  try {
    const cur = await getPeople();
    list.forEach((p) => { cur[p.id] = { ...cur[p.id], ...p, signature: p.signature || cur[p.id]?.signature }; });
    await AsyncStorage.setItem(KEY, JSON.stringify(cur));
  } catch { /* optional */ }
}
export async function getPeople(): Promise<Record<string, Person>> {
  try { return JSON.parse((await AsyncStorage.getItem(KEY)) || '{}'); } catch { return {}; }
}
export async function clearPeople() {
  await AsyncStorage.multiRemove([KEY, SCHOOL_KEY]).catch(() => {});
}
export { SCHOOL_KEY };
