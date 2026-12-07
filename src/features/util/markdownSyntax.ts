/**
 * The Markdown dialect used everywhere (editor, export, tests): GFM + math, with two
 * changes for notes full of pseudocode and calculations:
 *
 * - No indented code blocks. Code goes in fenced blocks here, and an indented line is
 *   indentation – pseudocode or structured notes – not a monospace block that appears
 *   as soon as a blank line comes before it.
 * - A `*` (or `**`) between two letters or digits is multiplication or a power, not
 *   emphasis: `b*h*0.5`, `2*x + 3*y` and `x**2` stay as written. Emphasis that starts or
 *   ends at a word boundary (`*kursiv*`, `**fet**`) works as before.
 */
import type { MarkdownConfig } from '@lezer/markdown';
import { mathSyntax } from '../math/syntax';

export const noIndentedCode: MarkdownConfig = { remove: ['IndentedCode'] };

const STAR = 42;
const isWordChar = (code: number) => code >= 0 && /[\p{L}\p{N}]/u.test(String.fromCharCode(code));

export const intrawordStar: MarkdownConfig = {
  parseInline: [
    {
      name: 'IntrawordStar',
      before: 'Emphasis',
      parse(cx, next, pos) {
        if (next !== STAR || pos <= cx.offset || !isWordChar(cx.char(pos - 1))) return -1;
        let end = pos;
        while (cx.char(end) === STAR) end++;
        // Plain text: consumed without adding a syntax node.
        return end < cx.end && isWordChar(cx.char(end)) ? end : -1;
      },
    },
  ],
};

export const markdownExtensions: MarkdownConfig[] = [mathSyntax, noIndentedCode, intrawordStar];
