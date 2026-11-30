import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';

/**
 * Pick an image and return a downscaled base64 data URL — the same strategy as
 * the web's compressImage(): raw phone photos are 3-8MB which proxies, caches
 * and the Sheets fallback (50k chars/cell) can't handle.
 */
export async function pickImage(opts: { maxSize?: number; quality?: number; png?: boolean; camera?: boolean } = {}): Promise<string | null> {
  const { maxSize = 320, quality = 0.8, png = false, camera = false } = opts;
  const perm = camera
    ? await ImagePicker.requestCameraPermissionsAsync()
    : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) throw new Error('Permission denied. Enable photo access in Settings.');
  const res = camera
    ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 })
    : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
  if (res.canceled || !res.assets?.[0]) return null;
  const a = res.assets[0];
  const scale = Math.min(1, maxSize / Math.max(a.width || maxSize, a.height || maxSize));
  const out = await ImageManipulator.manipulateAsync(
    a.uri,
    scale < 1 ? [{ resize: { width: Math.round((a.width || maxSize) * scale) } }] : [],
    { base64: true, compress: quality, format: png ? ImageManipulator.SaveFormat.PNG : ImageManipulator.SaveFormat.JPEG },
  );
  if (!out.base64) throw new Error('Could not read image');
  return `data:image/${png ? 'png' : 'jpeg'};base64,${out.base64}`;
}
