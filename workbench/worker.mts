import { parentPort } from 'node:worker_threads';
import { createExecutor, formatResult } from '@danielsimonjr/mathts-workbook';
import type { Run, Result } from './contract.mjs';

/** An execution failure is distinct from an individual assertion failure. */
export type WorkerReply =
  { ok: true; report: { ok: boolean; cells: Result[] } } | { ok: false; error: string };

// Send only plain data through IPC. Clone each branch independently because
// MDZ forbids YAML aliases. Cycles and engine instances use their display text.
function plainValue(value: unknown, ancestors = new WeakSet<object>()): unknown {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return value;
  if (typeof value === 'number') return value;
  if (typeof value !== 'object' || ancestors.has(value)) return undefined;
  const prototype: unknown = Object.getPrototypeOf(value);
  if (!Array.isArray(value) && prototype !== Object.prototype && prototype !== null)
    return undefined;

  ancestors.add(value);
  const data = Array.isArray(value)
    ? value.map((item) => plainValue(item, ancestors))
    : Object.fromEntries(
        Object.entries(value).map(([key, item]) => [key, plainValue(item, ancestors)])
      );
  ancestors.delete(value);
  return Object.values(data).includes(undefined) ? undefined : data;
}

const port = parentPort;
if (!port) throw new Error('Workbench evaluator must run in a worker');
port.on('message', async ({ workbook, only }: Run) => {
  let response: WorkerReply;
  try {
    // Reuse the loaded modules, never a previous tab's evaluation scope.
    const report = await createExecutor(workbook).runReport({ only });
    const cells: Result[] = report.cells.map(({ output, ...cell }) => {
      if (output === undefined) return cell;
      const result: Result = { ...cell, output: formatResult(output) };
      const value = plainValue(output);
      if (value !== undefined) result.value = value;
      return result;
    });
    response = { ok: true, report: { ok: report.ok, cells } };
    if (Buffer.byteLength(JSON.stringify(response)) > 4 * 1024 * 1024) {
      throw new Error('Results exceed 4 MiB. Run a smaller selection.');
    }
  } catch (error) {
    response = { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
  port.postMessage(response);
});
