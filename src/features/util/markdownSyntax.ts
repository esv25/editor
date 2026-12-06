/**
 * The Markdown dialect used everywhere (editor, export, tests): GFM + math, without
 * indented code blocks. Code goes in fenced blocks here, and an indented line is
 * indentation – pseudocode or structured notes – not a monospace block that appears
 * as soon as a blank line comes before it.
 */
import type { MarkdownConfig } from '@lezer/markdown';
import { mathSyntax } from '../math/syntax';

export const noIndentedCode: MarkdownConfig = { remove: ['IndentedCode'] };

export const markdownExtensions: MarkdownConfig[] = [mathSyntax, noIndentedCode];
