/**
 * Smart lists:
 * - Enter continues the list (new bullet / next number / new unchecked task)
 * - Enter on an empty item ends the list
 * - Backspace right after a marker removes it
 * - Tab / Shift+Tab nests / un-nests the item (with its sub-items)
 *
 * Enter/Backspace use lang-markdown's implementations. Indentation follows
 * CommonMark: a child item starts at the parent's content column, so
 * "1. foo" nests children by 3 spaces and "- foo" by 2.
 */
import { Prec, type ChangeSpec, type EditorState, type StateCommand } from '@codemirror/state';
import { keymap } from '@codemirror/view';
import { indentLess } from '@codemirror/commands';
import { deleteMarkupBackward, insertNewlineContinueMarkupCommand } from '@codemirror/lang-markdown';
import { insertIndent } from '../code/indentation';
import { applyChanges, columnOf, findEnclosing, leadingWhitespace, parseListLine, selectedLines } from './util/markdown';
import { applyListChanges, itemsEnd, relayout, siblingAbove, type ItemEdit } from './util/listLayout';
import type { Feature } from './types';

type Direction = 'in' | 'out';

/** The indent (in columns) the list item on `lineNo` should get, or null if it can't move. */
export function targetIndent(state: EditorState, lineNo: number, dir: Direction): number | null {
  const item = parseListLine(state.doc.line(lineNo).text);
  if (!item) return null;
  const current = columnOf(item.indent);
  for (let n = lineNo - 1; n >= 1; n--) {
    const text = state.doc.line(n).text;
    const other = parseListLine(text);
    if (!other) {
      // Blank lines and indented continuation text belong to the list; anything else ends it.
      if (text.trim() === '' || leadingWhitespace(text).length > 0) continue;
      break;
    }
    const indent = columnOf(other.indent);
    if (dir === 'in') {
      if (indent < current) return null; // we're the first child – nothing to nest under
      if (indent === current) return other.childIndent;
    } else if (indent < current) {
      return indent;
    }
  }
  return dir === 'out' && current > 0 ? 0 : null;
}

/** The list item line a selected line belongs to (itself, or the item above a continuation line). */
function ownerItem(state: EditorState, lineNo: number): number | null {
  if (parseListLine(state.doc.line(lineNo).text)) return lineNo;
  const item = findEnclosing(state, state.doc.line(lineNo).from, state.doc.line(lineNo).from, 'ListItem');
  return item ? state.doc.lineAt(item.from).number : null;
}

function shiftListItems(dir: Direction): StateCommand {
  return ({ state, dispatch }) => {
    // Code that merely looks like a list item ("- x" in a code block) isn't one.
    if (inCodeBlock(state)) return false;
    const lines = selectedLines(state);
    const first = ownerItem(state, lines[0].number);
    if (first === null) return false;
    const item = parseListLine(state.doc.line(first).text)!;
    const target = targetIndent(state, first, dir);
    if (target === null) return true; // in a list, but can't move: swallow Tab so focus stays
    const firstIndent = columnOf(item.indent);
    const delta = target - firstIndent;

    // Selected items at the first item's level (or above) move; everything below them
    // (sub-items, continuation text) follows its parent.
    const edits = new Map<number, ItemEdit>([[first, { indent: target }]]);
    let minIndent = firstIndent;
    for (const line of lines) {
      if (line.number < first || !parseListLine(line.text)) continue;
      const indent = columnOf(leadingWhitespace(line.text));
      minIndent = Math.min(minIndent, indent);
      if (indent <= firstIndent) edits.set(line.number, { indent: indent + delta });
    }

    // The moved item joins the list at its new level: same kind as the item before it there,
    // and a new numbered sub-list starts at 1.
    const sibling = siblingAbove(state, first, target);
    const markerFrom = item.indent.length;
    const markerTo = markerFrom + item.marker.length;
    let marker: string | null = null;
    if (sibling) {
      if (sibling.kind === 'ordered' && item.kind === 'bullet') marker = `${sibling.number! + 1}${sibling.marker.slice(-1)}`;
      else if (sibling.kind !== 'ordered' && item.kind === 'ordered') marker = sibling.marker;
    } else if (item.kind === 'ordered' && item.number !== 1) {
      marker = `1${item.marker.slice(-1)}`;
    }
    if (marker !== null) edits.set(first, { indent: target, replace: { to: markerTo, text: marker } });

    const last = itemsEnd(state, Math.max(first, lines[lines.length - 1].number), minIndent);
    const userEvent = dir === 'in' ? 'input.indent' : 'delete.dedent';
    // Renumber what ends up under the item too: after Shift+Tab, its former siblings below become its sub-items.
    const renumberTo = Math.max(last, itemsEnd(state, first, Math.min(target, minIndent)));
    applyListChanges(state, dispatch, relayout(state, first, last, edits), userEvent, { first, last: renumberTo });
    return true;
  };
}

/** Enter: continue the list; on an empty item, end the list (or go up one level). */
export const continueList = insertNewlineContinueMarkupCommand({ nonTightLists: false });

/**
 * Enter on an empty top-level item ends the list with a blank line. Without it, text typed
 * on the next line would be a continuation of the last item (CommonMark's lazy lines).
 */
export const endList: StateCommand = ({ state, dispatch }) => {
  const range = state.selection.main;
  if (state.selection.ranges.length !== 1 || !range.empty) return false;
  const line = state.doc.lineAt(range.head);
  const item = parseListLine(line.text);
  if (!item || item.indent !== '' || range.head !== line.to || line.text.slice(item.contentOffset).trim() !== '') return false;
  if (line.number === 1 || state.doc.line(line.number - 1).text.trim() === '' || inCodeBlock(state)) return false;
  dispatch(
    state.update({
      changes: { from: line.from, to: line.to, insert: '\n' },
      selection: { anchor: line.from + 1 },
      scrollIntoView: true,
      userEvent: 'input',
    }),
  );
  return true;
};

export const indentListItem = shiftListItems('in');
export const outdentListItem = shiftListItems('out');

/** One indent level in prose (pseudocode, structured notes): what Tab inserts. */
export const PROSE_INDENT = 2;

/** Prose outside lists: Tab/Shift+Tab move the selected lines one level (two spaces). */
function shiftProse(dir: Direction): StateCommand {
  return ({ state, dispatch }) => {
    const changes = selectedLines(state).flatMap((line): ChangeSpec[] => {
      if (dir === 'in') return [{ from: line.from, insert: ' '.repeat(PROSE_INDENT) }];
      const ws = leadingWhitespace(line.text);
      const remove = ws.endsWith('\t') ? 1 : Math.min(ws.length, columnOf(ws) % PROSE_INDENT || PROSE_INDENT);
      return remove ? [{ from: line.from + ws.length - remove, to: line.from + ws.length }] : [];
    });
    applyChanges(state, dispatch, changes, dir === 'in' ? 'input.indent' : 'delete.dedent');
    return true;
  };
}

/** Words that start a block in pseudocode when the line ends with ":" (Norwegian and English). */
const BLOCK_WORDS = new Set(
  (
    'hvis ellers elif else if for mens while gjenta repeat inntil until def funksjon function prosedyre procedure ' +
    'algoritme algorithm metode method klasse class prøv try unntatt except catch finally til så then gjør do ' +
    'switch case tilfelle with når when løkke loop'
  ).split(' '),
);

/**
 * Does `text` (a line up to the cursor) open an indented block, as "hvis x > maks:" or
 * "finnMaks(liste):" do? Ordinary sentences ending in a colon ("Eksempel:") don't.
 */
export function opensBlock(text: string): boolean {
  const trimmed = text.trim();
  if (/^#/.test(trimmed)) return false;
  if (/[{[(]$/.test(trimmed)) return true;
  if (!trimmed.endsWith(':')) return false;
  if (leadingWhitespace(text).length > 0) return true; // already inside pseudocode
  const first = /^[\p{L}_]+/u.exec(trimmed)?.[0].toLowerCase() ?? '';
  return BLOCK_WORDS.has(first) || /\w\s*\(.*\)\s*:$/.test(trimmed);
}

/** Lines where Enter/Backspace keep to the indentation: not list items, quotes, code or tables. */
function proseLine(state: EditorState, lineNo: number): boolean {
  const line = state.doc.line(lineNo);
  if (parseListLine(line.text)) return false;
  const pos = line.from + leadingWhitespace(line.text).length;
  if (findEnclosing(state, pos, pos, ['Blockquote', 'FencedCode', 'BlockMath', 'Table', 'HTMLBlock'])) return false;
  // Inside a list item only continuation lines (pseudocode under a bullet) count.
  const item = findEnclosing(state, pos, pos, 'ListItem');
  return !item || state.doc.lineAt(item.from).number !== lineNo;
}

/**
 * Enter in indented prose (pseudocode): the new line keeps the indentation, one level more
 * after a line that opens a block ("hvis x > maks:").
 */
export const newlineKeepIndent: StateCommand = ({ state, dispatch }) => {
  if (state.selection.ranges.length !== 1) return false;
  const { from, to } = state.selection.main;
  const line = state.doc.lineAt(from);
  if (state.doc.lineAt(to).number !== line.number || !proseLine(state, line.number)) return false;
  const ws = leadingWhitespace(line.text);
  if (from - line.from < ws.length) return false; // cursor inside the indentation
  const indent = ws + (opensBlock(line.text.slice(0, from - line.from)) ? ' '.repeat(PROSE_INDENT) : '');
  if (!indent) return false;
  // Trailing spaces before the cursor would be a hard line break in Markdown, and a line
  // with only indentation is left empty.
  const end =
    line.text.trim() === '' ? line.from : from - /[ \t]*$/.exec(line.text.slice(ws.length, from - line.from))![0].length;
  dispatch(
    state.update({
      changes: { from: end, to, insert: '\n' + indent },
      selection: { anchor: end + 1 + indent.length },
      scrollIntoView: true,
      userEvent: 'input',
    }),
  );
  return true;
};

/** Backspace right after indentation in prose: back one level, as in a code editor. */
export const deleteIndentBackward: StateCommand = ({ state, dispatch }) => {
  const range = state.selection.main;
  if (state.selection.ranges.length !== 1 || !range.empty) return false;
  const line = state.doc.lineAt(range.head);
  const before = line.text.slice(0, range.head - line.from);
  if (before === '' || before.trim() !== '' || !proseLine(state, line.number)) return false;
  if (before.endsWith('\t')) return false;
  const remove = Math.min(before.length, columnOf(before) % PROSE_INDENT || PROSE_INDENT);
  dispatch(state.update({ changes: { from: range.head - remove, to: range.head }, scrollIntoView: true, userEvent: 'delete.backward' }));
  return true;
};

function inCodeBlock(state: EditorState): boolean {
  const { from, to } = state.selection.main;
  return findEnclosing(state, from, to, 'FencedCode') !== null;
}

/** Tab outside lists: code-style indent inside code blocks, a small shift in prose. */
export const tabOutsideList: StateCommand = (target) =>
  inCodeBlock(target.state) ? insertIndent(target) : shiftProse('in')(target);
export const shiftTabOutsideList: StateCommand = (target) =>
  inCodeBlock(target.state) ? indentLess(target) : shiftProse('out')(target);

export const smartLists: Feature = {
  id: 'smartLists',
  extension: () => [
    Prec.high(
      keymap.of([
        { key: 'Enter', run: newlineKeepIndent },
        { key: 'Enter', run: endList },
        { key: 'Enter', run: continueList },
        { key: 'Backspace', run: deleteIndentBackward },
        { key: 'Backspace', run: deleteMarkupBackward },
      ]),
    ),
    // Outside lists (and so also keeping focus in the editor).
    keymap.of([{ key: 'Tab', run: tabOutsideList, shift: shiftTabOutsideList }]),
  ],
  commands: [
    { id: 'list.indent', name: 'Rykk inn listepunkt', key: 'Tab', run: indentListItem },
    { id: 'list.outdent', name: 'Rykk ut listepunkt', key: 'Shift-Tab', run: outdentListItem },
  ],
};
