/**
 * Shared message/result shapes between `timeout-runner.ts` (the coordinator,
 * running on the caller's thread) and `run-worker.ts` (the `worker_threads`
 * entry point that actually executes the workbook). Kept in its own module so
 * neither side needs to import the other's runtime code — the worker script
 * stays a minimal, independently loadable entry point.
 *
 * Cell outputs are pre-formatted to strings (via `formatResult`) before they
 * cross the worker boundary: `postMessage` uses the structured-clone
 * algorithm, which cannot faithfully reproduce engine class instances
 * (Complex, matrices, BigNumber, …) — it either drops their prototype or
 * throws. Formatting to a string in the worker (the same rendering every
 * other report consumer already uses) sidesteps that entirely.
 */
import { isDeepStrictEqual } from 'node:util';
import { copyCell } from '../document/cell-history.js';
import { buildDependencyGraph, getDependentsOfMany } from '../document/graph.js';
import { formatResult } from '../render/formatter.js';
import type { CellResult, Workbook } from '../types.js';

/** A `CellResult` with its output pre-formatted to a string (or absent). */
export interface SerializedCellResult {
  id: string;
  type: CellResult['type'];
  status: CellResult['status'];
  output?: string;
  error?: string;
}

/** A `RunResult` whose cells are `SerializedCellResult`s. */
export interface SerializedRunResult {
  cells: SerializedCellResult[];
  ok: boolean;
}

/**
 * The message a worker posts when the run completes. `report` holds the result.
 */
export interface WorkerSuccessMessage {
  ok: true;
  report: SerializedRunResult;
  /** CLI-only typed outputs, in report order. */
  values?: unknown[];
}

/**
 * The message a worker posts when the run cannot complete. `error` holds the message.
 */
export interface WorkerFailureMessage {
  ok: false;
  error: string;
}

/** The single message a worker posts back before exiting. */
export type WorkerMessage = WorkerSuccessMessage | WorkerFailureMessage;

/** `workerData` passed to `run-worker.ts` when it is spawned. */
export interface RunWorkerData {
  /** Raw `.mtsw` source (YAML) — the worker parses it itself. */
  source: string;
  /** Retain plain values for CLI write-back alongside formatted worker results. */
  typed?: boolean;
}

/**
 * Copy plain data into a tree so shared children never produce YAML aliases.
 * Only an active ancestor is a cycle. Undefined signals an unsupported branch.
 */
function plainTree(value: unknown, ancestors: WeakSet<object>): unknown {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return value;
  // Structured clone and YAML both preserve NaN and infinities.
  if (typeof value === 'number') return value;
  if (typeof value !== 'object' || ancestors.has(value)) return undefined;
  const prototype: unknown = Object.getPrototypeOf(value);
  if (!Array.isArray(value) && prototype !== Object.prototype && prototype !== null)
    return undefined;

  ancestors.add(value);
  const copy = Array.isArray(value)
    ? value.map((item) => plainTree(item, ancestors))
    : Object.fromEntries(
        Object.entries(value).map(([key, item]) => [key, plainTree(item, ancestors)])
      );
  ancestors.delete(value);
  return Object.values(copy).includes(undefined) ? undefined : copy;
}

/** Preserve data, numbers and booleans. Use display text for engine instances. */
export function cacheValue(value: unknown): unknown {
  if (value === undefined) return undefined;
  const tree = plainTree(value, new WeakSet());
  return tree === undefined ? formatResult(value) : tree;
}

/** Apply fresh results to a copy and invalidate downstream caches when values change. */
export function updateWorkbookResults(workbook: Workbook, results: CellResult[]): Workbook {
  const byId = new Map(results.map((result) => [result.id, result]));
  const changed: string[] = [];
  const cells = workbook.cells.map((cell) => {
    const result = byId.get(cell.id);
    if (!result) return cell;
    const output = cacheValue(result.output);
    if (cell.error === result.error && isDeepStrictEqual(cell.output, output)) return cell;
    changed.push(cell.id);
    return copyCell(cell, { output, error: result.error });
  });
  if (!changed.length) return workbook;
  const stale = new Set(getDependentsOfMany(buildDependencyGraph(cells), changed));
  return {
    ...workbook,
    cells: cells.map((cell) =>
      stale.has(cell.id) && !byId.has(cell.id)
        ? copyCell(cell, { output: undefined, error: undefined })
        : cell
    ),
  };
}
