import { generatePDF } from 'react-native-html-to-pdf';
import ReactNativeBlobUtil from 'react-native-blob-util';

/** Writes a base64 PDF to the app cache. @returns the file path. */
export async function saveBase64Pdf(base64: string, fileName: string): Promise<string> {
  const path = `${ReactNativeBlobUtil.fs.dirs.CacheDir}/${fileName.replace(/[^\w.-]/g, '_')}.pdf`;
  await ReactNativeBlobUtil.fs.writeFile(path, base64, 'base64');
  return path;
}

/** Writes text (e.g. exported JSON) to the app cache. @returns the file path. */
export async function saveTextFile(text: string, fileName: string): Promise<string> {
  const path = `${ReactNativeBlobUtil.fs.dirs.CacheDir}/${fileName.replace(/[^\w.-]/g, '_')}`;
  await ReactNativeBlobUtil.fs.writeFile(path, text, 'utf8');
  return path;
}

/** Renders HTML to a PDF file (payslip, gate pass, e-way sheet). @returns the file path. */
export async function printToPdf(html: string, fileName: string): Promise<string> {
  const res = await generatePDF({ html, fileName: fileName.replace(/[^\w.-]/g, '_'), base64: false });
  if (!res.filePath) {
    throw new Error('PDF not created');
  }
  return res.filePath;
}

/**
 * Copies a file into the app's document directory (survives cache clean-up) so a queued photo is never lost.
 * @returns the new `file://` URI; falls back to the original uri if the copy fails.
 */
export async function persistFile(uri: string, folder = 'proof'): Promise<string> {
  try {
    const dir = `${ReactNativeBlobUtil.fs.dirs.DocumentDir}/${folder}`;
    if (!(await ReactNativeBlobUtil.fs.exists(dir))) {
      await ReactNativeBlobUtil.fs.mkdir(dir);
    }
    const dest = `${dir}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
    await ReactNativeBlobUtil.fs.cp(uri.replace(/^file:\/\//, ''), dest);
    return `file://${dest}`;
  } catch {
    return uri;
  }
}
