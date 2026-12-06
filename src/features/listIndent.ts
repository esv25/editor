/**
 * List layout in live preview (as in Word): each item's text starts at a fixed distance
 * after its marker, wrapped lines and continuation lines line up under the text (hanging
 * indent), and a sub-list starts under its parent's text. The spaces that nest items in
 * the Markdown are hidden; the layout comes from the list structure instead, so nesting is
 * clearly visible in a proportional font.
 *
 * Only display: the text is untouched. Without `hideMarkup` the raw Markdown is shown.
 */
import { RangeSet, type EditorState, type Range } from '@codemirror/state';
import { Decoration, ViewPlugin, type DecorationSet, type EditorView, type ViewUpdate } from '@codemirror/view';
import { syntaxTree } from '@codemirror/language';
import type { SyntaxNode } from '@lezer/common';
import { leadingWhitespace, parseListLine } from './util/markdown';
import type { Feature } from './types';

/** Room for the marker in em: the text starts this far after where the marker starts. */
export function markerWidth(marker: string, task: boolean): number {
  if (/\d/.test(marker)) return Math.max(marker.length, 2) * 0.55 + 0.5; // "1." … "99." alike, "100." wider
  return task ? CHECKBOX + TASK_GAP : 1.3;
}

/** The checkbox's width with its margin (`.cm-task-checkbox` in styles.css), and the gap after it. */
const CHECKBOX = 1.35;
const TASK_GAP = 0.45;

const hidden = Decoration.replace({});
const lineDecos = new Map<string, Decoration>();
const markDecos = new Map<number, Decoration>();
const em = (n: number) => `${Math.round(n * 100) / 100}em`;

function lineDeco(indent: number, hang: number): Decoration {
  const key = `${indent}/${hang}`;
  let deco = lineDecos.get(key);
  if (!deco) {
    const style = `padding-left: calc(6px + ${em(indent + hang)}); text-indent: -${em(hang)}`;
    deco = Decoration.line({ class: 'cm-list-line', attributes: { style } });
    lineDecos.set(key, deco);
  }
  return deco;
}

/** A fixed-width box for the marker; numbers are right-aligned (like Word), bullets left. */
function markDeco(width: number, numbered: boolean): Decoration {
  const key = numbered ? -width : width;
  let deco = markDecos.get(key);
  if (!deco) {
    const cls = numbered ? 'cm-list-marker cm-list-number' : 'cm-list-marker';
    deco = Decoration.mark({ class: cls, attributes: { style: `width: ${em(width)}` } });
    markDecos.set(key, deco);
  }
  return deco;
}

/** Marker width of the item starting at `item` (a ListItem node). */
function itemWidth(state: EditorState, item: SyntaxNode): number {
  const list = parseListLine(state.doc.lineAt(item.from).text);
  return list ? markerWidth(list.marker, list.kind === 'task') : 0;
}

function build(view: EditorView): DecorationSet {
  const { state } = view;
  const tree = syntaxTree(state);
  const decos: Range<Decoration>[] = [];
  const widths = new Map<number, number>(); // ListItem.from → marker width

  for (const { from, to } of view.visibleRanges) {
    for (let pos = from; pos <= to; ) {
      const line = state.doc.lineAt(pos);
      pos = line.to + 1;
      const ws = leadingWhitespace(line.text);
      if (ws.length === line.text.length) continue; // blank

      // The list items this line is inside, innermost first.
      const items: SyntaxNode[] = [];
      let skip = false;
      for (let node: SyntaxNode | null = tree.resolveInner(line.from + ws.length, 1); node; node = node.parent) {
        if (node.name === 'ListItem') items.push(node);
        // Code blocks and quotes lay themselves out; tables are widgets.
        else if (/^(FencedCode|CodeBlock|Blockquote|Table|HTMLBlock)$/.test(node.name)) skip = true;
      }
      if (skip || items.length === 0) continue;

      const width = (item: SyntaxNode) => {
        let w = widths.get(item.from);
        if (w === undefined) widths.set(item.from, (w = itemWidth(state, item)));
        return w;
      };
      const outer = items.slice(1).reduce((sum, item) => sum + width(item), 0);
      const own = width(items[0]);
      const startsItem = items[0].from >= line.from;
      const list = startsItem ? parseListLine(line.text) : null;

      if (list) {
        decos.push(lineDeco(outer, own).range(line.from));
        if (ws.length) decos.push(hidden.range(line.from, line.from + ws.length));
        const markerFrom = line.from + ws.length;
        const contentFrom = line.from + list.contentOffset;
        if (list.kind === 'task') {
          // The box is a widget (taskList) that a mark can't wrap: give the space after it a fixed width.
          // (On the cursor's line the "- " before the box shows too, and pushes the text along.)
          const space = /[ \t]*$/.exec(line.text.slice(0, list.contentOffset))![0].length;
          if (space) decos.push(markDeco(TASK_GAP, false).range(contentFrom - space, contentFrom));
        } else {
          decos.push(markDeco(own, list.kind === 'ordered').range(markerFrom, contentFrom));
        }
      } else {
        decos.push(lineDeco(outer + own, 0).range(line.from));
        if (ws.length) decos.push(hidden.range(line.from, line.from + ws.length));
      }
    }
  }
  return RangeSet.of(decos, true);
}

const listIndentPlugin = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;
    constructor(view: EditorView) {
      this.decorations = build(view);
    }
    update(u: ViewUpdate) {
      if (u.docChanged || u.viewportChanged || syntaxTree(u.startState) !== syntaxTree(u.state)) {
        this.decorations = build(u.view);
      }
    }
  },
  { decorations: (v) => v.decorations },
);

export const listIndent: Feature = {
  id: 'listIndent',
  extension: (settings) => (settings.hideMarkup ? listIndentPlugin : []),
};
