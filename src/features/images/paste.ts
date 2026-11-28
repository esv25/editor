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
  // One pass over the HTML, piece by piece, rather than stripping the wrapping
  // away with replace(): stripping can splice the leftovers into new markup
  // (`<sty<style></style>le>`), while here every piece has to be recognised.
  // Anything else — text, another tag, a stray `<` — means it isn't just a picture.
  let images = 0;
  for (const [piece, tag] of html.matchAll(htmlPieces)) {
    if (tag === undefined) {
      if (piece.startsWith('<!--') || /^<style\b/i.test(piece)) continue;
      if (piece.replace(/&nbsp;/g, ' ').trim() !== '') return false;
    } else if (tag.toLowerCase() === 'img') {
      if (piece.startsWith('</')) return false;
      images++;
    } else if (!wrappingTags.has(tag.toLowerCase())) {
      return false;
    }
  }
  return images === 1;
}

/**
 * The pieces of an HTML fragment, in order: a comment, a <style> block, a tag
 * (group 1 is its name), a run of text, or a `<` that starts none of these.
 */
const htmlPieces = /<!--[\s\S]*?-->|<style\b[\s\S]*?<\/style\s*>|<\/?([a-z][a-z0-9-]*)\b[^>]*>|[^<]+|</gi;

/** Markup Windows and browsers wrap a copied picture in. */
const wrappingTags = new Set(['html', 'head', 'body', 'meta', 'span', 'div', 'p', 'picture', 'source', 'a', 'figure', 'br']);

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
