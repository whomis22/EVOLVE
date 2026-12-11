import { File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

/**
 * Keep the glowing particle figure made from the scan. Only this drawing of the
 * person's outline is kept, on the phone; the photo itself is never saved.
 * Returns something an <Image> can show.
 */
export function saveScanFigure(dataUrl: string): string {
  if (Platform.OS === 'web') return dataUrl;
  const b64 = dataUrl.replace(/^data:image\/\w+;base64,/, '');
  const file = new File(Paths.document, 'body-scan-figure.png');
  if (file.exists) file.delete();
  file.create();
  file.write(b64, { encoding: 'base64' });
  // Cache-buster so a new scan replaces the old picture straight away.
  return `${file.uri}?v=${Date.now()}`;
}

export function deleteScanFigure() {
  if (Platform.OS === 'web') return;
  try {
    const file = new File(Paths.document, 'body-scan-figure.png');
    if (file.exists) file.delete();
  } catch {}
}
