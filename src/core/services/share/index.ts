import Share from 'react-native-share';

/** Shares a local file (pdf/json/...). Resolves false if the user dismissed the sheet. */
export async function shareFile(path: string, mime = 'application/pdf', title?: string): Promise<boolean> {
  try {
    await Share.open({ url: path.startsWith('file://') ? path : `file://${path}`, type: mime, title, failOnCancel: false });
    return true;
  } catch {
    return false;
  }
}

/** Shares plain text. */
export async function shareText(message: string): Promise<boolean> {
  try {
    await Share.open({ message, failOnCancel: false });
    return true;
  } catch {
    return false;
  }
}
