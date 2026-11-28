/**
 * Pasting pictures (screenshots, figures copied from other programs) with
 * Ctrl+V or right click → Lim inn: the picture is saved as a file in a
 * "figurer" folder next to the note and linked on its own line. The browser
 * can't save files by path, so there the picture goes into the text as a
 * data: URL. `image.paste` (Ctrl+Shift+V) pastes the picture even when the
 * clipboard has text too.
 */
import { EditorView } from '@codemirror/view';
import { syntaxTree } from '@codemirror/language';
import type { EditorState } from '@codemirror/state';
import { storage } from '../../storage';
import { button, el, openModal } from '../../ui/modal';
import { imageMarkdown, relativeImagePath } from '../util/imagePath';
import { insertBlockBelow } from './commands';
import { MAX_INLINE_IMAGE_BYTES, pastedImageExtension, pastedImageName, prefersImage } from './paste';

/** The folder relative image paths resolve against (the active document's; imageContext.baseDir). */
type BaseDir = () => string | undefined;

function message(title: string, text: string): void {
  const m = openModal(title);
  m.body.append(el('p', '', text));
  const ok = button('OK', () => m.close(), 'primary');
  m.footer.append(ok);
  ok.focus();
}

/** Pictures in a paste, in the order they were copied. Only types the editor can show. */
function imagesIn(data: DataTransfer): File[] {
  const files: File[] = [];
  for (const item of Array.from(data.items)) {
    if (item.kind !== 'file' || !pastedImageExtension(item.type)) continue;
    const file = item.getAsFile();
    if (file) files.push(file);
  }
  return files;
}

/** In code (a code block, inline code) a picture link wouldn't be drawn. */
function inCode(state: EditorState): boolean {
  for (let node = syntaxTree(state).resolveInner(state.selection.main.head, -1); node.parent; node = node.parent) {
    if (node.name === 'FencedCode' || node.name === 'CodeBlock' || node.name === 'InlineCode') return true;
  }
  return false;
}

function dataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

const sep = (dir: string) => (dir.includes('\\') ? '\\' : '/');

/** Save one picture and give the destination to write in the link. */
async function store(blob: Blob, name: string | undefined, baseDir: BaseDir): Promise<string | null> {
  const extension = pastedImageExtension(blob.type);
  if (!extension) return null;
  if (storage.createBinary) {
    const base = baseDir();
    // A note that isn't saved yet: next to where new notes are saved, linked by its full path.
    const dir = base ?? (await storage.defaultFolder?.());
    const folder = dir ? `${dir}${sep(dir)}figurer` : undefined;
    const file = await storage.createBinary(new Uint8Array(await blob.arrayBuffer()), pastedImageName(name), extension, folder);
    return file.path ? relativeImagePath(base, file.path) : null;
  }
  if (blob.size > MAX_INLINE_IMAGE_BYTES) {
    const mb = (blob.size / 1_000_000).toLocaleString('nb', { maximumFractionDigits: 1 });
    message(
      'Bildet er for stort',
      `Bildet er ${mb} MB. I nettleseren legges innlimte bilder rett i dokumentet, og da kan de være høyst ` +
        `${MAX_INLINE_IMAGE_BYTES / 1_000_000} MB. I skrivebordsappen lagres de som filer, uten grense.`,
    );
    return null;
  }
  return dataUrl(blob);
}

/** Save the pictures and link each on its own line at the cursor. */
async function pasteImages(view: EditorView, images: { blob: Blob; name?: string }[], baseDir: BaseDir): Promise<void> {
  try {
    for (const { blob, name } of images) {
      const dest = await store(blob, name, baseDir);
      if (dest) insertBlockBelow(imageMarkdown(dest))(view);
    }
    view.focus();
  } catch (err) {
    console.error('Kunne ikke lime inn bildet', err);
    message('Kunne ikke lime inn bildet', String(err instanceof Error ? err.message : err));
  }
}

/** Ctrl+V and right click → Lim inn (both arrive as a paste event). */
export const pasteHandler = (baseDir: BaseDir) =>
  EditorView.domEventHandlers({
    paste(event, view) {
      const data = event.clipboardData;
      if (!data || view.state.readOnly) return false;
      const images = imagesIn(data);
      const content = { text: data.getData('text/plain'), html: data.getData('text/html'), hasImage: images.length > 0 };
      if (!prefersImage(content) || inCode(view.state)) return false;
      event.preventDefault();
      const pasted = images.map((file) => ({ blob: file, name: file.name }));
      void pasteImages(view, pasted, baseDir);
      return true;
    },
  });

/**
 * Lim inn som bilde: the clipboard's picture even when it has text too (a figure
 * from PowerPoint with text in it). With no picture, the text is pasted as usual.
 */
export async function pasteAsImage(view: EditorView, baseDir: BaseDir): Promise<void> {
  let items: ClipboardItems;
  try {
    items = await navigator.clipboard.read();
  } catch (err) {
    console.warn('Kunne ikke lese utklippstavlen', err);
    message('Kunne ikke lese utklippstavlen', 'Editoren fikk ikke lov til å lese utklippstavlen. Prøv Ctrl+V.');
    return;
  }
  const images: { blob: Blob }[] = [];
  let text = '';
  for (const item of items) {
    const type = item.types.find((t) => pastedImageExtension(t));
    if (type) images.push({ blob: await item.getType(type) });
    else if (!text && item.types.includes('text/plain')) text = await (await item.getType('text/plain')).text();
  }
  if (images.length > 0 && !inCode(view.state)) await pasteImages(view, images, baseDir);
  else if (text) view.dispatch(view.state.replaceSelection(text), { scrollIntoView: true, userEvent: 'input.paste' });
  view.focus();
}
