import { describe, expect, it } from 'vitest';
import { run } from './helpers';
import { toggleHeading, makeHeading } from '../src/features/headings';
import { toggleBold, toggleItalic, toggleInlineCode } from '../src/features/inlineFormat';
import { toggleList } from '../src/features/lists';
import { toggleCodeBlock } from '../src/features/codeBlocks';
import { toggleTaskDone } from '../src/features/taskList';
import {
  continueList as insertNewlineContinueMarkup,
  deleteIndentBackward,
  endList,
  indentListItem,
  newlineKeepIndent,
  opensBlock,
  outdentListItem,
  shiftTabOutsideList,
} from '../src/features/smartLists';
import { deleteMarkupBackward } from '@codemirror/lang-markdown';

describe('headings', () => {
  it('adds, switches and removes', () => {
    expect(run(toggleHeading(2), 'Tit|tel')).toBe('## Tit|tel');
    expect(run(toggleHeading(1), '## Tit|tel')).toBe('# Tit|tel');
    expect(run(toggleHeading(1), '# Tit|tel')).toBe('Tit|tel');
    expect(run(toggleHeading(2), '|')).toBe('## |');
    expect(run(toggleHeading(2), '- pun|kt')).toBe('## pun|kt');
  });
  it('makeHeading never removes', () => {
    expect(run(makeHeading(2), 'Tit|tel')).toBe('## Tit|tel');
    expect(run(makeHeading(2), '# Tit|tel')).toBe('# Tit|tel');
  });
});

describe('inline formatting', () => {
  it('wraps a selection', () => {
    expect(run(toggleBold, 'a <ord> b')).toBe('a **<ord>** b');
    expect(run(toggleBold, 'a < ord > b')).toBe('a  **<ord>**  b');
  });
  it('unwraps when inside or selecting', () => {
    expect(run(toggleBold, 'a **o|rd** b')).toBe('a o|rd b');
    expect(run(toggleBold, 'a <**ord**> b')).toBe('a <ord> b');
    expect(run(toggleItalic, 'a *o|rd* b')).toBe('a o|rd b');
    expect(run(toggleInlineCode, 'a `o|rd` b')).toBe('a o|rd b');
  });
  it('wraps the word at the cursor', () => {
    expect(run(toggleItalic, 'a o|rd b')).toBe('a *o|rd* b');
  });
  it('inserts an empty pair when not in a word', () => {
    expect(run(toggleBold, 'a | b')).toBe('a **|** b');
  });
  it('italic inside bold adds italic', () => {
    expect(run(toggleItalic, '**o|rd**')).toBe('***o|rd***');
  });
});

describe('lists', () => {
  it('toggles bullets on multiple lines', () => {
    expect(run(toggleList('bullet'), '<a\nb>')).toBe('<- a\n- b>');
    expect(run(toggleList('bullet'), '<- a\n- b>')).toBe('<a\nb>');
  });
  it('puts the cursor after the marker on an empty line', () => {
    expect(run(toggleList('bullet'), '|')).toBe('- |');
    expect(run(toggleList('task'), '|')).toBe('- [ ] |');
  });
  it('numbers ordered lists and converts between kinds', () => {
    expect(run(toggleList('ordered'), '<- a\n- b\n\n- c>')).toBe('<1. a\n2. b\n\n3. c>');
    expect(run(toggleList('task'), '1. a|')).toBe('- [ ] a|');
    expect(run(toggleList('bullet'), '- [x] a|')).toBe('- a|');
  });
  it('continues numbering from the item above', () => {
    expect(run(toggleList('ordered'), '1. a\n2. b\nc|')).toBe('1. a\n2. b\n3. c|');
    expect(run(toggleList('ordered'), '1. a\n   1. x\nb|')).toBe('1. a\n   1. x\n2. b|');
  });
  it('keeps nesting when the marker width changes', () => {
    expect(run(toggleList('ordered'), '<- a\n  - b\n- c\n  - d>')).toBe('<1. a\n   1. b\n2. c\n   1. d>');
    expect(run(toggleList('bullet'), '<1. a\n   1. b\n2. c>')).toBe('<- a\n  - b\n- c>');
    expect(run(toggleList('ordered'), '- a|\n  - b')).toBe('1. a|\n   - b');
  });
});

describe('code blocks', () => {
  it('wraps and unwraps lines', () => {
    expect(run(toggleCodeBlock, '<a\nb>')).toBe('```\n<a\nb>\n```');
    expect(run(toggleCodeBlock, '```\na|\nb\n```')).toBe('a|\nb');
  });
  it('inserts an empty block on an empty line', () => {
    expect(run(toggleCodeBlock, 'x\n\n|')).toBe('x\n\n```\n|\n```');
  });
});

describe('tasks', () => {
  it('toggles done', () => {
    expect(run(toggleTaskDone, '- [ ] a|')).toBe('- [x] a|');
    expect(run(toggleTaskDone, '- [x] a|')).toBe('- [ ] a|');
  });
});

describe('smart lists', () => {
  it('continues lists on Enter', () => {
    expect(run(insertNewlineContinueMarkup, '- a|')).toBe('- a\n- |');
    expect(run(insertNewlineContinueMarkup, '1. a|')).toBe('1. a\n2. |');
    expect(run(insertNewlineContinueMarkup, '- [x] a|')).toBe('- [x] a\n- [ ] |');
  });
  it('ends the list on an empty item', () => {
    expect(run(insertNewlineContinueMarkup, '- a\n- |')).toBe('- a\n|');
  });
  it('ends a top-level list with a blank line, so the next text is not part of the last item', () => {
    expect(run(endList, '* a\n* |')).toBe('* a\n\n|');
    expect(run(endList, '- a\n  - |')).toBe('- a\n  - |'); // nested: left to continueList (goes up a level)
    expect(run(endList, '- a\n- b|')).toBe('- a\n- b|');
  });
  it('Backspace after a marker removes it', () => {
    expect(run(deleteMarkupBackward, '- a\n- |')).not.toBe('- a\n- |');
  });
  it('indents under the previous sibling at its content column', () => {
    expect(run(indentListItem, '- a\n- b|')).toBe('- a\n  - b|');
    expect(run(indentListItem, '1. a\n2. b|')).toBe('1. a\n   1. b|');
  });
  it('renumbers numbered lists when items move', () => {
    expect(run(indentListItem, '1. a\n2. b|\n3. c')).toBe('1. a\n   1. b|\n2. c');
    expect(run(indentListItem, '1. a\n   1. x\n2. b|\n3. c')).toBe('1. a\n   1. x\n   2. b|\n2. c');
    expect(run(outdentListItem, '1. a\n   1. b|\n   2. c\n2. d')).toBe('1. a\n2. b|\n   1. c\n3. d');
  });
  it('takes the kind of the list it moves into', () => {
    expect(run(outdentListItem, '1. a\n   - b|\n2. c')).toBe('1. a\n2. b|\n3. c');
    expect(run(outdentListItem, '- a\n   1. b|\n- c')).toBe('- a\n- b|\n- c');
  });
  it('keeps sub-items under an item whose marker gets wider', () => {
    expect(run(outdentListItem, '1. a\n   - b|\n     - c')).toBe('1. a\n2. b|\n   - c');
    const nine = '1. a\n   1. x\n   2. y\n   3. z\n   4. w\n   5. v\n   6. u\n   7. t\n   8. s\n   9. r\n';
    expect(run(indentListItem, `${nine}2. b|\n   - c`)).toBe(`${nine}   10. b|\n       - c`);
  });
  it('indents the item a continuation line belongs to', () => {
    expect(run(indentListItem, '- a\n- b\n  more|')).toBe('- a\n  - b\n    more|');
  });
  it('measures tab-indented items in columns', () => {
    expect(run(outdentListItem, '- a\n\t- b|')).toBe('- a\n- b|');
    expect(run(indentListItem, '- a\n\t- b\n\t- c|')).toBe('- a\n\t- b\n      - c|');
  });
  it('cannot indent the first item', () => {
    expect(run(indentListItem, '- a|')).toBe('- a|');
  });
  it('outdents to the parent level, bringing children', () => {
    expect(run(outdentListItem, '- a\n  - b|')).toBe('- a\n- b|');
    expect(run(outdentListItem, '- a\n  - b|\n    - c\n- d')).toBe('- a\n- b|\n  - c\n- d');
  });
  it('indent moves sub-items along', () => {
    expect(run(indentListItem, '- a\n- b|\n  - c')).toBe('- a\n  - b|\n    - c');
  });
  it('does nothing outside lists', () => {
    expect(run(indentListItem, 'tekst|')).toBe('tekst|');
  });
});

describe('indented prose (pseudocode)', () => {
  it('Enter keeps the indentation', () => {
    expect(run(newlineKeepIndent, '  maks = liste[0]|')).toBe('  maks = liste[0]\n  |');
    expect(run(newlineKeepIndent, 'vanlig tekst|')).toBe('vanlig tekst|'); // left to the default
  });
  it('Enter indents one level after a line that opens a block', () => {
    expect(run(newlineKeepIndent, 'finnMaks(liste):|')).toBe('finnMaks(liste):\n  |');
    expect(run(newlineKeepIndent, '  for hvert x i liste:|')).toBe('  for hvert x i liste:\n    |');
    expect(run(newlineKeepIndent, 'Hvis x > maks:|')).toBe('Hvis x > maks:\n  |');
    expect(run(newlineKeepIndent, 'Eksempel:|')).toBe('Eksempel:|');
  });
  it('Enter on a line with only indentation leaves it empty', () => {
    expect(run(newlineKeepIndent, 'a\n    |')).toBe('a\n\n    |');
  });
  it('Enter keeps indentation in continuation lines of a list item, not on the item itself', () => {
    expect(run(newlineKeepIndent, '- algoritme:\n  gjør a|')).toBe('- algoritme:\n  gjør a\n  |');
    expect(run(newlineKeepIndent, '- a|')).toBe('- a|');
  });
  it('Backspace after indentation goes back one level', () => {
    expect(run(deleteIndentBackward, 'a\n    |b')).toBe('a\n  |b');
    expect(run(deleteIndentBackward, 'a\n   |b')).toBe('a\n  |b');
    expect(run(deleteIndentBackward, 'a\n  x|')).toBe('a\n  x|');
  });
  it('Shift+Tab goes back one level', () => {
    expect(run(shiftTabOutsideList, '   a|')).toBe('  a|');
    expect(run(shiftTabOutsideList, '    a|')).toBe('  a|');
  });
  it('recognises lines that open a block', () => {
    expect(opensBlock('mens i < n:')).toBe(true);
    expect(opensBlock('funksjon f(x) {')).toBe(true);
    expect(opensBlock('Dette er viktig:')).toBe(false);
    expect(opensBlock('## Algoritme:')).toBe(false);
  });
});
