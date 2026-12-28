import { parentPort } from 'node:worker_threads';
import { createExecutor, formatResult } from '@danielsimonjr/mathts-workbook';
import type { Run, Result } from './contract.mjs';

/** An execution failure is distinct from an individual assertion failure. */
export type WorkerReply =
  { ok: true; report: { ok: boolean; cells: Result[] } } | { ok: false; error: string };

// Only send plain data through IPC. Units, fractions and other instances lose
// their prototypes on the way to the renderer, so keep their display text.
function plain(value: unknown, seen = new WeakSet<object>()): boolean {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return true;
  if (typeof value === 'number') return Number.isFinite(value);
  if (typeof value !== 'object' || seen.has(value)) return false;
  seen.add(value);
  return (
    (Array.isArray(value) || Object.getPrototypeOf(value) === Object.prototype) &&
    Object.values(value).every((v) => plain(v, seen))
  );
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
      if (plain(output)) result.value = output;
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
