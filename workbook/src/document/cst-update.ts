/**
 * CST/AST-preserving in-place YAML updater for `.mtsw` v1.0 & v2.0 workbooks.
 *
 * Uses `yaml`'s `parseDocument()` so comments, key order, formatting, line
 * endings, BOM, and unedited numeric tokens survive workbook edits cleanly.
 */

import { isDeepStrictEqual } from 'node:util';
import {
  parseDocument,
  isMap,
  isNode,
  isScalar,
  isSeq,
  type Document,
  type YAMLMap,
  type Scalar,
} from 'yaml';
import type { Cell, RuntimeConfig, Workbook } from '../types.js';
import { CELL_TYPE_KEYS, parseWorkbookDocument, serializeWorkbook } from './parser.js';
import { assertNoPollution } from './yaml-safe.js';

type FieldMap = Record<string, unknown>;

function buildCellFields(cell: Cell): FieldMap {
  const fields: FieldMap = {
    ...(cell.metadata ?? {}),
    id: cell.id,
    [cell.type]: cell.content,
  };
  if (cell.dependsOn && cell.dependsOn.length > 0) fields.depends_on = cell.dependsOn;
  if (cell.display && Object.keys(cell.display).length > 0) fields.display = cell.display;
  if (cell.output !== undefined) fields.output = cell.output;
  if (cell.error !== undefined) fields.error = String(cell.error);
  return fields;
}

function buildRuntimeFields(runtime: RuntimeConfig): FieldMap {
  const fields: FieldMap = {
    engine: runtime.engine ?? 'mathts',
    execution: runtime.execution ?? 'reactive',
  };
  if (runtime.timeout !== undefined) fields.timeout = runtime.timeout;
  if (runtime.backend !== undefined) fields.backend = runtime.backend;
  if (runtime.parallel !== undefined) fields.parallel = runtime.parallel;
  if (runtime.coordinates !== undefined) fields.coordinates = runtime.coordinates;
  return fields;
}

function createStyledNode(document: Document, value: unknown, prior: unknown): unknown {
  const replacement = document.createNode(value);
  if (isNode(prior) && isNode(replacement)) {
    replacement.comment = prior.comment;
    replacement.commentBefore = prior.commentBefore;
    replacement.spaceBefore = prior.spaceBefore;
    if (isScalar(prior) && isScalar(replacement) && typeof value === 'string') {
      if (value.includes('\n')) {
        (replacement as Scalar).type =
          prior.type === 'BLOCK_FOLDED' ? 'BLOCK_FOLDED' : 'BLOCK_LITERAL';
      } else if (prior.type === 'QUOTE_DOUBLE' || prior.type === 'QUOTE_SINGLE') {
        (replacement as Scalar).type = prior.type;
      }
    }
  } else if (isScalar(replacement) && typeof value === 'string' && value.includes('\n')) {
    (replacement as Scalar).type = 'BLOCK_LITERAL';
  }
  return replacement;
}

function patchMapping(
  document: Document,
  map: YAMLMap,
  before: FieldMap,
  after: FieldMap,
  preserveUnknownKeys = false
): void {
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  for (const key of keys) {
    const hasAfter = Object.prototype.hasOwnProperty.call(after, key);
    const nextValue = hasAfter ? after[key] : undefined;
    const prevValue = Object.prototype.hasOwnProperty.call(before, key) ? before[key] : undefined;
    if (isDeepStrictEqual(prevValue, nextValue)) continue;

    if (nextValue === undefined) {
      if (!preserveUnknownKeys || Object.prototype.hasOwnProperty.call(before, key)) {
        map.delete(key);
      }
      continue;
    }

    const prior = map.get(key, true);
    if (
      isMap(prior) &&
      typeof prevValue === 'object' &&
      prevValue !== null &&
      !Array.isArray(prevValue) &&
      typeof nextValue === 'object' &&
      nextValue !== null &&
      !Array.isArray(nextValue)
    ) {
      patchMapping(document, prior, prevValue as FieldMap, nextValue as FieldMap, false);
      continue;
    }

    const replacement = createStyledNode(document, nextValue, prior);
    map.set(key, replacement);
  }
}

function patchCells(
  document: Document,
  root: YAMLMap,
  beforeCells: Cell[],
  afterCells: Cell[]
): void {
  const existingSeq = root.get('cells', true);
  if (!isSeq(existingSeq)) {
    const seq = document.createNode(afterCells.map(buildCellFields));
    root.set('cells', seq);
    return;
  }

  const byId = new Map<string, { cell: Cell; node: YAMLMap }>();
  for (let i = 0; i < beforeCells.length; i++) {
    const cell = beforeCells[i]!;
    const item = existingSeq.items[i];
    if (isMap(item)) {
      byId.set(cell.id, { cell, node: item });
    }
  }

  existingSeq.items = afterCells.map((nextCell) => {
    const existing = byId.get(nextCell.id);
    if (!existing) {
      const node = document.createNode(buildCellFields(nextCell));
      if (isMap(node)) {
        const contentNode = node.get(nextCell.type, true);
        if (isScalar(contentNode) && nextCell.content.includes('\n')) {
          contentNode.type = 'BLOCK_LITERAL';
        }
      }
      return node;
    }

    const { cell: prevCell, node } = existing;

    // Handle cell type change in-place so key order and comments stay intact.
    if (prevCell.type !== nextCell.type) {
      const typePair = node.items.find(
        (pair) => isScalar(pair.key) && pair.key.value === prevCell.type
      );
      if (typePair && isScalar(typePair.key)) {
        typePair.key.value = nextCell.type;
      } else {
        for (const k of CELL_TYPE_KEYS) node.delete(k);
        node.set(nextCell.type, createStyledNode(document, nextCell.content, undefined));
      }
    }

    const prevFields = buildCellFields({ ...prevCell, type: nextCell.type });
    const nextFields = buildCellFields(nextCell);
    patchMapping(document, node, prevFields, nextFields, false);
    return node;
  });
}

function stringifyPreservingNumbers(document: Document): string {
  document.schema.tags = document.schema.tags.map((tag) => {
    const stringify = tag.stringify;
    if (
      !stringify ||
      (tag.tag !== 'tag:yaml.org,2002:int' && tag.tag !== 'tag:yaml.org,2002:float')
    ) {
      return tag;
    }
    return {
      ...tag,
      stringify: (node, ...args) => node.source ?? stringify(node, ...args),
    };
  });
  return document.toString({ lineWidth: 0 });
}

/**
 * Update an existing `.mtsw` v1.0 or v2.0 YAML document in place using `yaml`'s
 * `parseDocument()` CST/AST so comments, key order, line endings, BOM, and
 * untouched formatting are preserved.
 */
export function updateWorkbookCst(originalYaml: string, next: Workbook): string {
  assertNoPollution(next);

  if (!originalYaml.trim()) {
    return serializeWorkbook(next);
  }

  const hasBom = originalYaml.startsWith('\ufeff');
  const rawText = hasBom ? originalYaml.slice(1) : originalYaml;
  const usesCrlf = rawText.includes('\r\n');
  const hadTrailingNewline = rawText.endsWith('\n');

  const doc = parseDocument(rawText, {
    schema: 'core',
    merge: false,
    logLevel: 'silent',
    keepSourceTokens: true,
  });

  if (doc.errors.length > 0) {
    throw new Error(`Invalid original YAML: ${doc.errors[0]!.message}`);
  }
  if (!isMap(doc.contents)) {
    throw new Error('Cannot update non-mapping YAML workbook document');
  }

  const parsedBefore = parseWorkbookDocument(doc.toJS());
  if (!parsedBefore.workbook) {
    throw new Error(parsedBefore.errors?.join('; ') ?? 'Original YAML is not a valid workbook');
  }
  const before = parsedBefore.workbook;
  const root = doc.contents as YAMLMap;

  // Version
  const nextVersion = String(next.version ?? '1.0');
  if (before.version !== nextVersion) {
    const prior = root.get('version', true);
    root.set('version', createStyledNode(doc, nextVersion, prior));
  }

  // Metadata
  const beforeMeta = { ...(before.metadata ?? {}) } as FieldMap;
  const nextMeta = { ...(next.metadata ?? {}) } as FieldMap;
  if (!isDeepStrictEqual(beforeMeta, nextMeta)) {
    const priorMeta = root.get('metadata', true);
    if (isMap(priorMeta)) {
      patchMapping(doc, priorMeta, beforeMeta, nextMeta, true);
    } else if (Object.keys(nextMeta).length > 0) {
      root.set('metadata', doc.createNode(nextMeta));
    }
  }

  // Runtime
  const beforeRuntime = buildRuntimeFields(before.runtime);
  const nextRuntime = buildRuntimeFields(next.runtime);
  if (!isDeepStrictEqual(beforeRuntime, nextRuntime)) {
    const priorRuntime = root.get('runtime', true);
    if (isMap(priorRuntime)) {
      patchMapping(doc, priorRuntime, beforeRuntime, nextRuntime, true);
    } else {
      root.set('runtime', doc.createNode(nextRuntime));
    }
  }

  // Cells
  patchCells(doc, root, before.cells, next.cells);

  let edited = stringifyPreservingNumbers(doc);
  if (usesCrlf) {
    edited = edited.replace(/\r?\n/g, '\r\n');
  }
  if (!hadTrailingNewline) {
    edited = edited.replace(/\r?\n$/, '');
  }
  return hasBom ? '\ufeff' + edited : edited;
}
