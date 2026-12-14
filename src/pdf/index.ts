import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import { Result } from '../lib/types';
import { getPeople } from '../lib/people';
import { schoolService, SchoolInfo } from '../services/school';
import { studentsService } from '../services/students';
import { authService } from '../services/auth';
import { hydrateResultForPdf } from '../services/resultStats';
import { buildReportHtml, PdfContext } from './buildHtml';

/** Remote logos are inlined as data URLs so the PDF renders offline and never blocks on a slow image. */
async function inline(url?: string | null): Promise<string | null> {
  if (!url) return null;
  if (url.startsWith('data:')) return url;
  if (!/^https?:/i.test(url)) return null;
  try {
    const tmp = `${FileSystem.cacheDirectory}pdfimg_${Date.now()}`;
    const r = await FileSystem.downloadAsync(url, tmp);
    const b64 = await FileSystem.readAsStringAsync(r.uri, { encoding: FileSystem.EncodingType.Base64 });
    await FileSystem.deleteAsync(r.uri, { idempotent: true });
    return `data:image/${/\.png(\?|$)/i.test(url) ? 'png' : 'jpeg'};base64,${b64}`;
  } catch { return url; }
}

async function buildContext(result: Result): Promise<PdfContext> {
  // Best-effort refreshes — everything falls back to what is cached on-device.
  await Promise.allSettled([authService.getSignatories()]);
  const people = await getPeople();
  const school: SchoolInfo | null = await schoolService.get().catch(() => null);
  if (school && !school.logo && school.logoUrl) school.logo = (await inline(school.logoUrl)) || undefined;

  let photo: string | null = null;
  try {
    const list = await studentsService.getByClass(result.class);
    photo = (list.find((s) => s.$id === result.studentId || s.admissionNumber === result.admissionNumber)?.photo) || null;
  } catch { /* fall through to the full list */ }
  if (!photo) {
    try {
      const all = await studentsService.getAll();
      photo = (all.find((s) => s.$id === result.studentId || s.admissionNumber === result.admissionNumber)?.photo) || null;
    } catch { /* no photo */ }
  }

  const teacher = people[result.createdBy];
  const admins = Object.values(people).filter((p) => p.role === 'admin');
  const principal = admins.find((p) => p.signature) || admins[0];
  return {
    school, photo: await inline(photo),
    teacher: { name: teacher?.name, signature: await inline(teacher?.signature) },
    principal: { name: principal?.name, signature: await inline(principal?.signature) },
  };
}

/** Builds the PDF file for a result and returns its local URI. */
export async function generateResultPdf(result: Result): Promise<string> {
  const hydrated = await hydrateResultForPdf(result);
  const html = buildReportHtml(hydrated, await buildContext(hydrated));
  const { uri } = await Print.printToFileAsync({ html, width: 595, height: 842 }); // A4 @72dpi
  const name = `${result.studentName}_${result.term}_${result.resultType}_${result.session}`.replace(/[^\w-]+/g, '_');
  const dest = `${FileSystem.cacheDirectory}${name}.pdf`;
  await FileSystem.deleteAsync(dest, { idempotent: true });
  await FileSystem.moveAsync({ from: uri, to: dest });
  return dest;
}

/** Generate + open the native share sheet (save to Files, WhatsApp, print, …). */
export async function downloadResultPdf(result: Result): Promise<void> {
  const uri = await generateResultPdf(result);
  if (Platform.OS === 'web' || !(await Sharing.isAvailableAsync())) {
    await Print.printAsync({ uri });
    return;
  }
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: 'Result sheet' });
}
