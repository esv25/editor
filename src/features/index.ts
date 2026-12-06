/**
 * All editor features, in the order their extensions are added.
 * To add a feature: create src/features/<name>.ts exporting a `Feature`
 * and list it here.
 */
import type { Feature } from './types';
import { livePreview } from './livePreview';
import { codeBlocks } from './codeBlocks';
import { codeBlockTools } from './codeBlockTools';
import { headings } from './headings';
import { inlineFormat } from './inlineFormat';
import { lists } from './lists';
import { indentLayout } from './indentLayout';
import { taskList } from './taskList';
import { smartLists } from './smartLists';
import { headingSuggestion } from './headingSuggestion';
import { closeBrackets } from './closeBrackets';
import { images } from './images';
import { math } from './math';
import { tables } from './tables';
import { exam } from './exam';

export const features: Feature[] = [
  livePreview,
  codeBlocks,
  codeBlockTools,
  images,
  tables,
  exam,
  math,
  headings,
  inlineFormat,
  lists,
  indentLayout,
  taskList,
  smartLists,
  headingSuggestion,
  closeBrackets,
];
