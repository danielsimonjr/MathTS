import type { Cell } from '../types.js';

// Only local edits establish row identity. Serialized snapshots, including IPC
// payloads, cannot claim another cell's annotations by declaring a rename.
const history = new WeakMap<Cell, readonly string[]>();

/**
 * Record that the cell has no original row, even if it is later renamed.
 * @param cell - The newly inserted cell.
 */
export function markAdded(cell: Cell): void {
  history.set(cell, []);
}

/**
 * Identify a new cell independently of its id and content.
 * @param cell - The cell being saved.
 * @returns Whether the editor created the cell without a source row.
 */
export function wasAdded(cell: Cell): boolean {
  return history.get(cell)?.length === 0;
}

/**
 * Extend a source cell's history before changing its id.
 * @param cell - The copy that still has the previous id.
 * @param newId - The validated replacement id.
 */
export function recordRename(cell: Cell, newId: string): void {
  const ids = history.get(cell) ?? [cell.id];
  if (ids.at(-1) === cell.id) history.set(cell, [...ids, newId]);
}

/**
 * Check the source row associated with a cell.
 * @param cell - The edited cell.
 * @param sourceId - The id in the verified source document.
 * @returns Whether an explicit rename led from the source id to the current id.
 */
export function renamedFrom(cell: Cell, sourceId: string): boolean {
  const ids = history.get(cell);
  return ids?.at(-1) === cell.id && ids.includes(sourceId);
}

/**
 * Detect a rename whose destination and an earlier id both identify source rows.
 * @param cell - The cell being saved.
 * @param sourceIds - Ids still present in the verified source being patched.
 * @returns Whether reusing the destination row would confuse two cell identities.
 */
export function hasRenameConflict(cell: Cell, sourceIds: ReadonlySet<string>): boolean {
  const ids = history.get(cell);
  return (
    ids?.at(-1) === cell.id &&
    sourceIds.has(cell.id) &&
    ids.some((id) => id !== cell.id && sourceIds.has(id))
  );
}

/**
 * Copy a cell without losing its identity when editing or updating cached results.
 * @param cell - The original cell.
 * @param changes - Fields to replace in the copy.
 * @returns A shallow copy with the same source history.
 */
export function copyCell(cell: Cell, changes: Partial<Omit<Cell, 'id'>>): Cell {
  const copy = { ...cell, ...changes };
  const ids = history.get(cell);
  if (ids) history.set(copy, ids);
  return copy;
}
