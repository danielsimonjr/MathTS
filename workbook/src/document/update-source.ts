/**
 * Edit the verified source tree. Reconstructing the document from Workbook
 * would discard comments and fields outside the execution model.
 */
import { isDeepStrictEqual } from 'node:util';
import { isMap, isNode, isScalar, isSeq, visit, type Document, type YAMLMap } from 'yaml';
import type { Cell, Workbook } from '../types.js';
import { hasRenameConflict, renamedFrom, wasAdded } from './cell-history.js';
import { readYamlDocument } from './mdz.js';
import { isV2Version, parseWorkbookDocument } from './parser.js';
import { assertNoPollution } from './yaml-safe.js';

function model(document: Document): Workbook {
  const parsed = parseWorkbookDocument(document.toJS({ maxAliasCount: 0 }));
  if (!parsed.workbook || parsed.warnings?.length)
    throw new Error(parsed.errors?.[0] ?? parsed.warnings?.[0] ?? 'Invalid workbook');
  return parsed.workbook;
}

function mapping(node: unknown): YAMLMap {
  if (!isMap(node)) throw new Error('Cannot update a non-mapping YAML field without losing data');
  return node;
}

// Explicit undefined (e.g. stripOutputs) and an empty dependency list
// have the same semantics as an omitted field in a workbook.
function comparable(workbook: Workbook) {
  return {
    ...workbook,
    cells: workbook.cells.map((cell) => ({
      ...cell,
      dependsOn: cell.dependsOn ?? [],
      metadata: cell.metadata ?? {},
      output: cell.output,
      error: cell.error,
    })),
  };
}

type Fields = Record<string, unknown>;

function protectMetadata(old: object, next: object, editable: string[] = []): void {
  for (const key of Object.keys(old)) {
    if (!Object.hasOwn(next, key) && !editable.includes(key)) {
      throw new Error(
        'Refusing to drop custom metadata "' + key + '". Extract the source to edit it.'
      );
    }
  }
}

function fields(cell: Cell): Fields {
  return {
    ...cell.metadata,
    ...(cell.display && { display: cell.display }),
    id: cell.id,
    [cell.type]: cell.content,
    depends_on: cell.dependsOn?.length ? cell.dependsOn : undefined,
    output: cell.output,
    error: cell.error,
  };
}

/** An unmatched row can only be rebuilt if it has no hidden annotations. */
function annotated(node: YAMLMap): boolean {
  if (node.has('language') || node.has('format')) return true;
  let found = false;
  visit(node, (_key, child) => {
    if (isNode(child) && (child.comment || child.commentBefore)) {
      found = true;
      return visit.BREAK;
    }
    return undefined;
  });
  return found;
}

/** Only touch values the model changed. In particular, keep structured data cells structured. */
function patch(document: Document, node: YAMLMap, old: Fields, next: Fields): void {
  for (const key of new Set([...Object.keys(old), ...Object.keys(next)])) {
    const value = Object.hasOwn(next, key) ? next[key] : undefined;
    if (isDeepStrictEqual(old[key], value)) continue;
    if (value === undefined) {
      node.delete(key);
      continue;
    }
    const prior = node.get(key, true);
    const previous = old[key];
    if (
      isMap(prior) &&
      previous &&
      typeof previous === 'object' &&
      !Array.isArray(previous) &&
      value &&
      typeof value === 'object' &&
      !Array.isArray(value)
    ) {
      patch(document, prior, previous as Fields, value as Fields);
      continue;
    }
    const replacement = document.createNode(value);
    if (isScalar(prior) && isScalar(replacement) && typeof value === 'string') {
      if (value.includes('\n')) {
        replacement.type = prior.type === 'BLOCK_FOLDED' ? 'BLOCK_FOLDED' : 'BLOCK_LITERAL';
      } else if (prior.type === 'QUOTE_DOUBLE' || prior.type === 'QUOTE_SINGLE') {
        replacement.type = prior.type;
      }
    }
    if (isNode(prior)) {
      replacement.comment = prior.comment;
      replacement.commentBefore = prior.commentBefore;
      replacement.spaceBefore = prior.spaceBefore;
    }
    node.set(key, replacement);
  }
}

function patchRows(document: Document, sequence: unknown, before: Cell[], after: Cell[]): void {
  if (!isSeq(sequence)) throw new Error('Expected a cells list');
  const rows = new Map(
    before.map((cell, i) => [cell.id, { cell, node: mapping(sequence.items[i]) }])
  );
  const ids = new Set(after.map((c) => c.id));
  const removed = before.filter((c) => !ids.has(c.id));
  const added = after.filter((c) => !rows.has(c.id));
  if (removed.length && added.length) {
    // Equal content alone cannot distinguish a rename from deleting a private
    // note and adding another cell. Only an explicit edit can transfer ownership.
    const from = removed[0];
    const to = added[0];
    if (
      removed.length === 1 &&
      added.length === 1 &&
      renamedFrom(to, from.id) &&
      from.type === to.type &&
      from.content === to.content &&
      isDeepStrictEqual(from.metadata, to.metadata)
    ) {
      rows.set(to.id, rows.get(from.id)!);
    } else if (removed.some((cell) => cell.metadata || annotated(rows.get(cell.id)!.node))) {
      throw new Error(
        'Ambiguous cell replacement. Save each rename separately or extract the source to edit it.'
      );
    }
  }
  sequence.items = after.map((cell) => {
    const row = rows.get(cell.id);
    if (!row) return document.createNode(fields(cell));
    const { node, cell: old } = row;
    protectMetadata(old.metadata ?? {}, cell.metadata ?? {});
    if (old.type !== cell.type) {
      const pair = node.items.find((item) => isScalar(item.key) && item.key.value === old.type);
      if (!pair || !isScalar(pair.key)) throw new Error('Missing cell type in YAML source');
      pair.key.value = cell.type;
    }
    patch(document, node, fields({ ...old, type: cell.type }), fields(cell));
    return node;
  });
}

/**
 * Apply edits to a verified workbook source, keeping the original bytes on a no-op.
 * The caller validates profile-specific graph and chart constraints before publishing.
 *
 * @param source - Original UTF-8 workbook source from a verified document.
 * @param next - Desired workbook, including any new cached outputs.
 * @param options - Only the text editor may explicitly upgrade a v1 workbook to v2.
 * @returns Source bytes whose reparsed workbook matches the requested model.
 * @throws If source annotations cannot be attributed safely or a value cannot round-trip.
 */
export function updateSource(
  source: Buffer,
  next: Workbook,
  options: { allowUpgrade?: boolean } = {}
): Buffer {
  const text = new TextDecoder('utf-8', { fatal: true }).decode(source);
  const document = readYamlDocument(text);
  const before = model(document);
  // A swap or replacement can leave an identical model. Check ownership before
  // both the byte-preserving shortcut and the id-based patch.
  const sourceIds = new Set(before.cells.map((cell) => cell.id));
  if (next.cells.some((cell) => hasRenameConflict(cell, sourceIds))) {
    throw new Error(
      'Ambiguous cell replacement. Save each deletion or rename separately. ' +
        'If you already saved a rename, reopen the saved file before reusing an id.'
    );
  }
  const additions = new Set(next.cells.filter(wasAdded).map((cell) => cell.id));
  if (additions.size) {
    for (const [index, cell] of before.cells.entries()) {
      if (additions.has(cell.id) && annotated(mapping(document.getIn(['cells', index])))) {
        throw new Error(
          `Ambiguous cell replacement. Save the deletion before reusing annotated cell id "${cell.id}".`
        );
      }
    }
  }
  const expected = comparable(next);
  if (isDeepStrictEqual(comparable(before), expected)) return Buffer.from(source);
  assertNoPollution(next);
  const root = mapping(document.contents);
  if (before.version !== next.version) {
    if (!options.allowUpgrade || isV2Version(before.version) || !isV2Version(next.version))
      throw new Error('Cannot change workbook version when saving');
    patch(document, root, { version: before.version }, { version: next.version });
  }
  protectMetadata(before.metadata, next.metadata, [
    'title',
    'author',
    'description',
    'tags',
    'created',
    'modified',
    ...(isV2Version(before.version) ? ['bibliography'] : []),
  ]);
  for (const key of ['metadata', 'runtime'] as const) {
    if (isDeepStrictEqual(before[key], next[key])) continue;
    if (!root.has(key)) root.set(key, document.createNode(next[key]));
    else patch(document, mapping(root.get(key, true)), { ...before[key] }, { ...next[key] });
  }
  patchRows(document, root.get('cells'), before.cells, next.cells);

  let edited = stringifySource(document);
  if (text.includes('\r\n')) edited = edited.replaceAll('\n', '\r\n');
  if (!text.endsWith('\n') && edited.endsWith('\n')) edited = edited.replace(/\r?\n$/, '');
  const bytes = Buffer.from(edited);
  const verified = readYamlDocument(bytes.toString('utf8'));
  if (
    !isDeepStrictEqual(comparable(model(verified)), expected) ||
    !isDeepStrictEqual(verified.toJS({ maxAliasCount: 0 }), document.toJS({ maxAliasCount: 0 }))
  ) {
    throw new Error(
      'Cannot save this edit without changing workbook values. Extract the source for review.'
    );
  }
  return source.subarray(0, 3).equals(Buffer.from('\ufeff'))
    ? Buffer.concat([source.subarray(0, 3), bytes])
    : bytes;
}

/**
 * Preserve original numeric tokens even when JavaScript rounded their values.
 * Edits replace nodes via createNode, so new values have no source and use the
 * usual YAML formatter. Clone the tags locally because schemas share defaults.
 *
 * @param document - A verified YAML tree edited by replacement.
 * @returns The updated workbook source with unmodified numbers intact.
 */
export function stringifySource(document: Document): string {
  document.schema.tags = document.schema.tags.map((tag) => {
    const stringify = tag.stringify;
    if (
      !stringify ||
      (tag.tag !== 'tag:yaml.org,2002:int' && tag.tag !== 'tag:yaml.org,2002:float')
    )
      return tag;
    return {
      ...tag,
      stringify: (node, ...args) => node.source ?? stringify(node, ...args),
    };
  });
  return document.toString({ lineWidth: 0 });
}
