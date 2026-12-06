/**
 * Keeping list structure intact when items change: nesting follows the parent's content
 * column (so a marker that grows from "- " to "1. " takes its sub-items along), and
 * numbered lists are renumbered after items move in or out of them.
 */
import type { ChangeSpec, EditorState, Transaction } from '@codemirror/state';
import { applyChanges, columnOf, leadingWhitespace, parseListLine, treeUpTo, type ListLine } from './markdown';

export interface ItemEdit {
  /** New indent in columns (otherwise it follows the nearest list item above). */
  indent?: number;
  /** Replace the line text from after the indent up to `to` (an offset in the line) with `text`. */
  replace?: { to: number; text: string };
}

interface Frame {
  oldIndent: number;
  oldContent: number;
  newIndent: number;
  newContent: number;
}

/**
 * Changes that apply `edits` to lines first..last and move every other line along with the
 * list item it belongs to. Lines whose item didn't move are left alone.
 */
export function relayout(state: EditorState, first: number, last: number, edits: Map<number, ItemEdit>): ChangeSpec[] {
  const changes: ChangeSpec[] = [];
  const stack: Frame[] = [];
  for (let n = first; n <= last; n++) {
    const line = state.doc.line(n);
    const text = line.text;
    const edit = edits.get(n);
    if (!edit && text.trim() === '') continue;
    const ws = leadingWhitespace(text);
    const oldIndent = columnOf(ws);
    while (stack.length && stack[stack.length - 1].oldIndent >= oldIndent) stack.pop();
    const top = stack[stack.length - 1];
    let newIndent = oldIndent;
    if (edit?.indent !== undefined) newIndent = Math.max(0, edit.indent);
    else if (top) {
      newIndent =
        oldIndent >= top.oldContent
          ? top.newContent + (oldIndent - top.oldContent)
          : Math.max(0, oldIndent + top.newIndent - top.oldIndent);
    }

    const replaceTo = edit?.replace ? edit.replace.to : ws.length;
    const indentText = newIndent === oldIndent ? ws : ' '.repeat(newIndent);
    const insert = indentText + (edit?.replace ? edit.replace.text : '');
    const oldItem = parseListLine(text);
    if (oldItem) {
      const newItem = parseListLine(insert + text.slice(replaceTo));
      stack.push({
        oldIndent,
        oldContent: oldItem.childIndent,
        newIndent,
        newContent: newItem ? newItem.childIndent : newIndent + (oldItem.childIndent - oldIndent),
      });
    }
    if (insert !== text.slice(0, replaceTo)) changes.push({ from: line.from, to: line.from + replaceTo, insert });
  }
  return changes;
}

/** The last line of the item(s) on `from..lineNo`: following lines that are blank or deeper than `indent`. */
export function itemsEnd(state: EditorState, lineNo: number, indent: number): number {
  let last = lineNo;
  for (let n = lineNo + 1; n <= state.doc.lines; n++) {
    const text = state.doc.line(n).text;
    if (text.trim() === '') continue;
    if (columnOf(leadingWhitespace(text)) <= indent) break;
    last = n;
  }
  return last;
}

/**
 * The nearest list item above `lineNo` at column `indent` – the sibling an item at that
 * column would follow – or null when it would start a new list there.
 */
export function siblingAbove(state: EditorState, lineNo: number, indent: number): ListLine | null {
  for (let n = lineNo - 1; n >= 1; n--) {
    const text = state.doc.line(n).text;
    if (text.trim() === '') continue;
    const item = parseListLine(text);
    const col = columnOf(leadingWhitespace(text));
    if (!item) {
      if (col > 0) continue; // continuation text inside the list
      return null;
    }
    if (col > indent) continue;
    return col === indent ? item : null;
  }
  return null;
}

/**
 * Renumber the numbered lists that overlap from..to: every item follows the one before it
 * (the first in a top-level list keeps its number). Sub-items move along when a number gets wider ("9." → "10.").
 */
export function renumberChanges(state: EditorState, from: number, to: number): ChangeSpec[] {
  const tree = treeUpTo(state, to);
  const markers: ChangeSpec[] = [];
  const shift = new Map<number, number>();
  tree.iterate({
    from,
    to,
    enter(node) {
      if (node.name !== 'OrderedList') return;
      // A nested list counts from 1; a top-level one may start anywhere ("5. …").
      let expected: number | null = node.node.parent?.name === 'ListItem' ? 1 : null;
      for (let item = node.node.firstChild; item; item = item.nextSibling) {
        if (item.name !== 'ListItem') continue;
        const mark = item.getChild('ListMark');
        const m = mark && /^(\d+)([.)])$/.exec(state.sliceDoc(mark.from, mark.to));
        if (!mark || !m) continue;
        const number = parseInt(m[1], 10);
        expected ??= number;
        if (number !== expected) {
          const insert = `${expected}${m[2]}`;
          markers.push({ from: mark.from, to: mark.to, insert });
          const delta = insert.length - m[0].length;
          if (delta !== 0) {
            const firstLine = state.doc.lineAt(item.from).number;
            const lastLine = state.doc.lineAt(item.to).number;
            for (let n = firstLine + 1; n <= lastLine; n++) shift.set(n, (shift.get(n) ?? 0) + delta);
          }
        }
        expected++;
      }
    },
  });
  const changes = [...markers];
  for (const [n, delta] of shift) {
    const line = state.doc.line(n);
    if (line.text.trim() === '') continue;
    if (delta > 0) changes.push({ from: line.from, insert: ' '.repeat(delta) });
    else {
      const remove = Math.min(-delta, leadingWhitespace(line.text).length);
      if (remove > 0) changes.push({ from: line.from, to: line.from + remove });
    }
  }
  return changes;
}

/**
 * Apply list edits, then renumber the numbered lists on lines first..last (including
 * sub-lists that got a new parent) – as one undo step.
 */
export function applyListChanges(
  state: EditorState,
  dispatch: (tr: Transaction) => void,
  changes: ChangeSpec[],
  userEvent: string,
  lines: { first: number; last: number },
): void {
  const first = state.changes(changes);
  if (first.empty) return;
  const mid = state.update({ changes: first }).state;
  const from = first.mapPos(state.doc.line(lines.first).from, -1);
  const to = first.mapPos(state.doc.line(lines.last).to, 1);
  const second = mid.changes(renumberChanges(mid, from, to));
  applyChanges(state, dispatch, [first.compose(second)], userEvent);
}
