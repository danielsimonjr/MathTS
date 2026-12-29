import type { Cell } from '@danielsimonjr/mathts-workbook';
import type { Sheet } from './model.mjs';

/** Read-only navigation data. Source stays in the workbook and is never evaluated here. */
export interface OutlineEntry {
  cell: Cell;
  number: number;
  inputs: string[];
  dependents: string[];
  status?: 'Stale' | 'Error' | 'Failed' | 'Passed' | 'Not run';
  problem?: string;
}

/** Index the direct edges in both directions, including forward references. */
export function workbookOutline(sheet: Sheet): Map<string, OutlineEntry> {
  const index = new Map<string, OutlineEntry>();
  for (const cell of sheet.workbook.cells) {
    index.set(cell.id, {
      cell,
      number: index.size + 1,
      inputs: [...new Set(cell.dependsOn)],
      dependents: [],
    });
  }
  for (const entry of index.values()) {
    const { cell } = entry;
    for (const id of entry.inputs) {
      const input = index.get(id);
      if (input) input.dependents.push(cell.id);
      else entry.problem ??= `Missing input “${id}”`;
    }
    // Sheet deliberately omits stored MDZ test verdicts. Never infer a fresh
    // verdict from cell.output, or revive an error after an edit.
    const result = sheet.results.get(cell.id);
    if (entry.problem) entry.status = 'Error';
    else if (sheet.stale.has(cell.id)) entry.status = 'Stale';
    else if (result?.status === 'error') {
      entry.status = 'Error';
      entry.problem = result.error || 'Evaluation error';
    } else if (result?.status === 'fail') {
      entry.status = 'Failed';
      entry.problem = result.error || 'Test failed';
    } else if (cell.type === 'test') {
      entry.status = result?.status === 'pass' ? 'Passed' : 'Not run';
    }
  }
  return index;
}

/** Match literal text, or jump to an exact one-based position with # and a number. */
export function filterOutline(
  index: Map<string, OutlineEntry>,
  query: string,
  problemsOnly: boolean
): OutlineEntry[] {
  const text = query.trim().toLowerCase();
  const position = /^#\d+$/.test(text) ? Number(text.slice(1)) : undefined;
  return [...index.values()].filter(({ cell, number, problem }) => {
    if (problemsOnly && !problem) return false;
    if (!text) return true;
    if (position !== undefined) return number === position;
    return [cell.id, cell.type, cell.content, problem].some((s) => s?.toLowerCase().includes(text));
  });
}
