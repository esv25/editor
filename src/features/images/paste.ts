/**
 * Pasting pictures: whether a paste is a picture or text, and what the saved
 * file is called. Pure logic (tested in tests/imagePaste.test.ts); the
 * clipboard and file I/O are in clipboard.ts.
 */

/** What the clipboard holds, as far as choosing between text and a picture goes. */
export interface ClipboardContent {
  text: string;
  html: string;
  hasImage: boolean;
}

/**
 * An HTML fragment that is nothing but a picture ("Kopier bilde" in a
 * browser): one <img>, plus the wrapping Windows and browsers put around it.
 */
export function isOnlyImageHtml(html: string): boolean {
  const rest = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<\/?(html|head|body|meta|span|div|p|picture|source|a|figure|br)\b[^>]*>/gi, '')
    .replace(/<style\b[\s\S]*?<\/style>/gi, '')
    .replace(/&nbsp;/g, ' ');
  const images = rest.match(/<img\b[^>]*>/gi) ?? [];
  return images.length === 1 && rest.replace(/<img\b[^>]*>/gi, '').trim() === '';
}

/**
 * Paste the picture rather than the text? Office programs put a picture of the
 * selection next to the text (copy cells in Excel → a bitmap too), and then the
 * text is what's wanted. A picture with no text, or whose HTML is just the
 * picture, is pasted as a picture.
 */
export function prefersImage(content: ClipboardContent): boolean {
  if (!content.hasImage) return false;
  if (content.text.trim() === '') return true;
  return content.html !== '' && isOnlyImageHtml(content.html);
}

const extensions: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'image/bmp': 'bmp',
  'image/svg+xml': 'svg',
  'image/avif': 'avif',
};

/** The file extension for a pasted picture's type; null for types the editor can't show (e.g. TIFF). */
export function pastedImageExtension(mime: string): string | null {
  return extensions[mime.toLowerCase().split(';')[0].trim()] ?? null;
}

/** Names the clipboard gives pictures that aren't files (screenshots, "Kopier bilde"). */
const genericNames = /^(image|blob|bilde|unknown|clipboard|untitled|screenshot)?$/i;

/**
 * The base name (no extension) a pasted picture is saved under: the copied
 * file's own name when it has one ("graf.png" copied in Explorer), else "bilde".
 * Characters Windows doesn't allow in file names are dropped.
 */
export function pastedImageName(fileName: string | undefined): string {
  const base = (fileName ?? '')
    .replace(/\.[^.]*$/, '')
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '')
    .replace(/[\s.]+$/, '')
    .trim();
  return genericNames.test(base) ? 'bilde' : base;
}

/**
 * Largest picture put straight into the document as a data: URL (the browser,
 * which can't save files next to it). The document is kept in localStorage
 * until it's saved, and that has room for a few MB in all.
 */
export const MAX_INLINE_IMAGE_BYTES = 1_500_000;
