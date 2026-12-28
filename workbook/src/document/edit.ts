/**
 * Pure, immutable cell-mutation operations on a Workbook.
 *
 * Every op returns a NEW workbook (the input is never mutated) and enforces the
 * runnable-valid invariants — unique + identifier-safe ids, supported cell
 * types, existing `depends_on` references, no self-dependency, and no dependency
 * cycle. An op that would break an invariant throws; callers must not write the
 * file on a throw.
 */

import { isMap, isScalar, isSeq, parseDocument } from 'yaml';
import type { Workbook, Cell, CellType } from '../types.js';
import { copyCell, markAdded, recordRename } from './cell-history.js';
import {
  isValidIdentifier,
  isV2Version,
  SUPPORTED_CELL_TYPES,
  V2_SUPPORTED_CELL_TYPES,
} from './parser.js';
import { buildDependencyGraph, detectCycles, getDependentsOfMany } from './graph.js';

/**
 * Insertion point for a cell. The functions use the first field that is set, in this
 * order: `at` (an index), `before` (a cell id), `after` (a cell id). With no field set,
 * the cell goes at the end.
 */
export interface CellPosition {
  before?: string;
  after?: string;
  at?: number;
}

/**
 * Result of `removeCell()`: the new workbook and the cells that were detached from the
 * removed cell.
 */
export interface RemoveResult {
  workbook: Workbook;
  /** Cells whose `depends_on` was edited to detach the removed cell (force). */
  changedCells: string[];
}

function cloneWorkbook(wb: Workbook): Workbook {
  return {
    ...wb,
    metadata: { ...wb.metadata },
    runtime: { ...wb.runtime },
    cells: wb.cells.map((c) =>
      copyCell(c, {
        ...(c.dependsOn ? { dependsOn: [...c.dependsOn] } : {}),
        ...(c.metadata ? { metadata: { ...c.metadata } } : {}),
      })
    ),
  };
}

function assertSupportedType(type: string, version: string): asserts type is CellType {
  const supported = isV2Version(version) ? V2_SUPPORTED_CELL_TYPES : SUPPORTED_CELL_TYPES;
  if (!(supported as string[]).includes(type)) {
    throw new Error(`Unsupported cell type '${type}' (supported: ${supported.join(', ')})`);
  }
}

function indexOfCell(wb: Workbook, id: string): number {
  const i = wb.cells.findIndex((c) => c.id === id);
  if (i < 0) throw new Error(`No such cell: '${id}'`);
  return i;
}

/** Validate dependency ids against the (already-mutated) workbook; return them. */
function validateDeps(wb: Workbook, dependsOn: string[], selfId: string): string[] {
  const ids = new Set(wb.cells.map((c) => c.id));
  for (const dep of dependsOn) {
    if (dep === selfId) throw new Error(`Cell '${selfId}' cannot depend on itself`);
    if (!ids.has(dep)) {
      throw new Error(`depends_on references unknown cell '${dep}'`);
    }
  }
  return dependsOn;
}

/**
 * Throw only if `after` has a dependency cycle that `before` did not — so an op
 * is blamed only for cycles it *introduces*. A workbook that was already cyclic
 * stays editable (you can edit toward fixing it).
 */
function assertNoNewCycle(before: Workbook, after: Workbook): void {
  if (detectCycles(buildDependencyGraph(before.cells)).length > 0) return;
  const cycles = detectCycles(buildDependencyGraph(after.cells));
  if (cycles.length > 0) {
    throw new Error(
      `Operation would create a dependency cycle: ${cycles.map((c) => c.join(' -> ')).join('; ')}`
    );
  }
}

/** Drop stale values and diagnostics on the cloned cells before any static export or save. */
function invalidate(wb: Workbook, changed: string[]): void {
  if (changed.length === 0) return;
  const stale = new Set(changed);
  for (const id of getDependentsOfMany(buildDependencyGraph(wb.cells), changed)) stale.add(id);
  for (const cell of wb.cells) {
    if (!stale.has(cell.id)) continue;
    delete cell.output;
    delete cell.error;
  }
}

/** Resolve a position to an insertion index within `wb.cells`. */
function resolveInsertIndex(wb: Workbook, position?: CellPosition): number {
  if (!position) return wb.cells.length;
  if (position.at !== undefined) {
    if (!Number.isInteger(position.at) || position.at < 0 || position.at > wb.cells.length) {
      throw new Error(`--at ${position.at} out of range (0..${wb.cells.length})`);
    }
    return position.at;
  }
  if (position.before !== undefined) {
    const i = wb.cells.findIndex((c) => c.id === position.before);
    if (i < 0) throw new Error(`--before: no such cell '${position.before}'`);
    return i;
  }
  if (position.after !== undefined) {
    const i = wb.cells.findIndex((c) => c.id === position.after);
    if (i < 0) throw new Error(`--after: no such cell '${position.after}'`);
    return i + 1;
  }
  return wb.cells.length;
}

/**
 * Add a cell and return a new workbook. The input workbook does not change.
 *
 * @param wb - The workbook to start from.
 * @param spec - The id, type, content and dependencies of the new cell.
 * @param position - Where to put the cell. The default is the end.
 * @returns A new workbook that contains the cell.
 * @throws Error if the id is not an identifier or is a duplicate, if the type is not
 * supported, if a dependency is unknown or is the cell itself, if the position is not
 * valid, or if the change creates a new dependency cycle.
 */
export function addCell(
  wb: Workbook,
  spec: { id: string; type: CellType; content?: string; dependsOn?: string[] },
  position?: CellPosition
): Workbook {
  if (!isValidIdentifier(spec.id)) {
    throw new Error(`Invalid cell id '${spec.id}': must be an identifier ([A-Za-z_][A-Za-z0-9_]*)`);
  }
  if (wb.cells.some((c) => c.id === spec.id)) {
    throw new Error(`Duplicate cell id '${spec.id}'`);
  }
  assertSupportedType(spec.type, wb.version);

  const next = cloneWorkbook(wb);
  const cell: Cell = { id: spec.id, type: spec.type, content: spec.content ?? '' };
  markAdded(cell);
  const deps = spec.dependsOn ? validateDeps(next, spec.dependsOn, spec.id) : undefined;
  if (deps && deps.length > 0) cell.dependsOn = deps;

  next.cells.splice(resolveInsertIndex(next, position), 0, cell);
  assertNoNewCycle(wb, next);
  return next;
}

/**
 * Change the content, type or dependencies of a cell and return a new workbook. The
 * input workbook does not change. A changed cell and its dependents lose their stored results.
 *
 * @param wb - The workbook to start from.
 * @param id - The id of the cell to change.
 * @param changes - The fields to change. An absent field keeps its value.
 * @returns A new workbook that contains the changed cell.
 * @throws Error if the cell does not exist, if the type is not supported, if a
 * dependency is unknown or is the cell itself, or if the change creates a new
 * dependency cycle.
 */
export function editCell(
  wb: Workbook,
  id: string,
  changes: { content?: string; type?: CellType; dependsOn?: string[] }
): Workbook {
  const next = cloneWorkbook(wb);
  const cell = next.cells[indexOfCell(next, id)];

  let touched = false;
  if (changes.type !== undefined && changes.type !== cell.type) {
    assertSupportedType(changes.type, wb.version);
    cell.type = changes.type;
    touched = true;
  }
  if (changes.content !== undefined && changes.content !== cell.content) {
    cell.content = changes.content;
    touched = true;
  }
  if (changes.dependsOn !== undefined) {
    const deps = validateDeps(next, changes.dependsOn, id);
    const current = cell.dependsOn ?? [];
    if (deps.length !== current.length || deps.some((dep, index) => dep !== current[index])) {
      if (deps.length > 0) cell.dependsOn = [...deps];
      else delete cell.dependsOn;
      touched = true;
    }
  }

  if (touched) invalidate(next, [id]);
  // Only a dependency change can affect the graph; content/type edits can't.
  if (changes.dependsOn !== undefined) assertNoNewCycle(wb, next);
  return next;
}

/**
 * Remove a cell and return a new workbook. The input workbook does not change.
 *
 * If other cells depend on the removed cell, the function throws, unless `force` is
 * set. With `force`, the function removes the dependency from each dependent cell. It
 * also clears the stored results of those cells and their transitive dependents.
 *
 * @param wb - The workbook to start from.
 * @param id - The id of the cell to remove.
 * @param options - Set `force` to detach the dependent cells.
 * @returns The new workbook and the ids of the detached cells.
 * @throws Error if the cell does not exist, or if it has dependents and `force` is not set.
 */
export function removeCell(wb: Workbook, id: string, options?: { force?: boolean }): RemoveResult {
  const next = cloneWorkbook(wb);
  indexOfCell(next, id); // throws if missing

  const dependents = next.cells.filter((c) => (c.dependsOn ?? []).includes(id)).map((c) => c.id);
  if (dependents.length > 0 && !options?.force) {
    throw new Error(
      `Cell '${id}' has dependents: ${dependents.join(', ')} (use --force to remove and detach)`
    );
  }

  const changedCells: string[] = [];
  for (const c of next.cells) {
    if (c.dependsOn?.includes(id)) {
      c.dependsOn = c.dependsOn.filter((d) => d !== id);
      if (c.dependsOn.length === 0) delete c.dependsOn;
      changedCells.push(c.id);
    }
  }
  next.cells = next.cells.filter((c) => c.id !== id);
  invalidate(next, changedCells);
  return { workbook: next, changedCells };
}

/**
 * Move a cell to a new position and return a new workbook. The input workbook does not
 * change. A move relative to the cell itself returns an unchanged copy.
 *
 * @param wb - The workbook to start from.
 * @param id - The id of the cell to move.
 * @param position - The new position.
 * @returns A new workbook with the cell at the new position.
 * @throws Error if the cell does not exist or if the position is not valid.
 */
export function moveCell(wb: Workbook, id: string, position: CellPosition): Workbook {
  // Moving relative to itself is a no-op.
  if (position.before === id || position.after === id) return cloneWorkbook(wb);

  const next = cloneWorkbook(wb);
  const from = indexOfCell(next, id);
  const [cell] = next.cells.splice(from, 1);
  next.cells.splice(resolveInsertIndex(next, position), 0, cell);
  return next;
}

/** Rewrite tensor operands, leaving comments and index labels such as the i in A_{i,i} alone. */
function renameOperand(text: string, deps: Set<string>, oldId: string, newId: string): string {
  const tokens = /#[^\r\n]*|\{[^}\r\n]*\}|\^[\p{L}\p{N}]|[\p{L}\p{N}_]+/gu;
  return text.replace(tokens, (token, offset: number) => {
    const brace = token.endsWith('_') && text[offset + token.length] === '{';
    if (brace) return token === oldId + '_' ? newId + '_' : token;
    if (token === oldId) return newId;
    // As in parseIndexedRefAt, an exact dependency A_i wins over indexing A.
    const split = token.lastIndexOf('_');
    if (split < 1 || token.slice(0, split) !== oldId || deps.has(token)) return token;
    const indices = token.slice(split + 1);
    if (!indices) return token;
    return deps.has(newId + '_' + indices) ? newId + '_{' + indices + '}' : newId + '_' + indices;
  });
}

/** A v2 descriptor can contain literal paths, coordinates and options alongside references. */
function renameDescriptor(cell: Cell, oldId: string, newId: string): string {
  const { content, type } = cell;
  if (type === 'import') return content;
  const deps = new Set(cell.dependsOn);
  if (type === 'tensor' && !/^\s*\w+\s*:(?!=)/m.test(content)) {
    return renameOperand(content, deps, oldId, newId);
  }
  const doc = parseDocument(content, { schema: 'core', merge: false, logLevel: 'silent' });
  if (doc.errors.length || !isMap(doc.contents)) return content;
  let changed = false;
  function rewrite(node: unknown): void {
    if (isSeq(node)) {
      for (const item of node.items) rewrite(item);
    } else if (isScalar(node) && typeof node.value === 'string') {
      const next = renameOperand(node.value, deps, oldId, newId);
      if (next !== node.value) {
        node.value = next;
        changed = true;
      }
    }
  }
  if (type === 'export') {
    if (doc.get('source') !== oldId) return content;
    doc.set('source', newId);
  } else {
    for (const key of ['expression', 'einstein', 'contraction', 'values', 'components', 'metric']) {
      rewrite(doc.get(key, true));
    }
    if (!changed) return content;
  }
  return doc.toString({ lineWidth: 0 }).trimEnd();
}

/**
 * Rename a cell and return a new workbook. The input workbook does not change.
 *
 * Each dependent cell gets the new id in its `dependsOn` list. The function also
 * updates tensor operands and export sources in v2. Ordinary cell content uses
 * whole-word matching, which can also change the old id inside a string literal.
 * Preserve the renamed cell's result and invalidate the rewritten dependents.
 *
 * @param wb - The workbook to start from.
 * @param oldId - The current id.
 * @param newId - The new id.
 * @returns A new workbook with the renamed cell.
 * @throws Error if the cell does not exist, or if `newId` is not an identifier or is a duplicate.
 */
export function renameCell(wb: Workbook, oldId: string, newId: string): Workbook {
  if (oldId === newId) return cloneWorkbook(wb);

  const next = cloneWorkbook(wb);
  const cell = next.cells[indexOfCell(next, oldId)];
  if (!isValidIdentifier(newId)) {
    throw new Error(`Invalid cell id '${newId}': must be an identifier ([A-Za-z_][A-Za-z0-9_]*)`);
  }
  if (next.cells.some((c) => c.id === newId)) {
    throw new Error(`Duplicate cell id '${newId}'`);
  }

  recordRename(cell, newId);
  cell.id = newId;
  // A dependent references its dependency by id as a variable in its content,
  // so renaming must rewrite BOTH the depends_on edge AND those by-id references
  // (whole-identifier matches) — otherwise scope has `newId` but the content
  // still asks for `oldId`. `oldId` is a validated identifier, so it is
  // regex-safe to interpolate. (Best-effort: a `\b` match could also touch the
  // id inside a string literal in a dependent's content.)
  const reference = new RegExp(`\\b${oldId}\\b`, 'g');
  const rewritten: string[] = [];
  for (const c of next.cells) {
    if (c.dependsOn?.includes(oldId)) {
      c.content =
        isV2Version(wb.version) &&
        (c.type === 'tensor' || c.type === 'import' || c.type === 'export')
          ? renameDescriptor(c, oldId, newId)
          : c.content.replace(reference, newId);
      c.dependsOn = c.dependsOn.map((d) => (d === oldId ? newId : d));
      rewritten.push(c.id);
    }
  }
  invalidate(next, rewritten);
  return next;
}

/** Update workbook-level metadata fields (only the provided ones). */
export function setMetadata(
  wb: Workbook,
  changes: { title?: string; author?: string; description?: string; tags?: string[] }
): Workbook {
  const next = cloneWorkbook(wb);
  if (changes.title !== undefined) next.metadata.title = changes.title;
  if (changes.author !== undefined) next.metadata.author = changes.author;
  if (changes.description !== undefined) next.metadata.description = changes.description;
  if (changes.tags !== undefined) next.metadata.tags = changes.tags;
  return next;
}
