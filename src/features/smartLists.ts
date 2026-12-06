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

export const indentListItem = shiftListItems('in');
export const outdentListItem = shiftListItems('out');

/** Prose outside lists: Tab/Shift+Tab move the selected lines by two spaces. */
function shiftProse(dir: Direction): StateCommand {
  return ({ state, dispatch }) => {
    const changes = selectedLines(state).flatMap((line): ChangeSpec[] => {
      if (dir === 'in') return [{ from: line.from, insert: '  ' }];
      const remove = Math.min(2, leadingWhitespace(line.text).length);
      return remove ? [{ from: line.from, to: line.from + remove }] : [];
    });
    applyChanges(state, dispatch, changes, dir === 'in' ? 'input.indent' : 'delete.dedent');
    return true;
  };
}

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
        { key: 'Enter', run: continueList },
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
