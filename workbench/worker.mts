import { createHash } from 'node:crypto';
import { parentPort } from 'node:worker_threads';
import {
  buildDependencyGraph,
  configureBackend,
  createExecutor,
  formatResult,
  getAncestors,
  getBackendDiagnostics,
  type BackendDiagnostics,
  type WorkbookBackendPreference,
  type Cell,
  type Workbook,
} from '@danielsimonjr/mathts-workbook';
import type { Run, Result } from './contract.mjs';

export interface WorkerRequest extends Run {
  backend?: WorkbookBackendPreference;
  incremental?: boolean;
  sessionKey?: string;
  parallel?: boolean;
  cachedOutputs?: Record<string, unknown>;
}

/** An execution failure is distinct from an individual assertion failure. */
export type WorkerReply =
  | {
      ok: true;
      report: {
        ok: boolean;
        cells: Result[];
        backend?: BackendDiagnostics;
        cachedCount?: number;
      };
    }
  | { ok: false; error: string };

const MAX_RESPONSE_BYTES = 4 * 1024 * 1024;
const MAX_SESSIONS = 16;

type TransferableTypedArray = Float64Array | Float32Array | Uint8Array;

function isTransferableTypedArray(value: unknown): value is TransferableTypedArray {
  return (
    value instanceof Float64Array || value instanceof Float32Array || value instanceof Uint8Array
  );
}

function cloneTypedArray(arr: TransferableTypedArray): TransferableTypedArray {
  if (arr instanceof Float64Array) return new Float64Array(arr);
  if (arr instanceof Float32Array) return new Float32Array(arr);
  return new Uint8Array(arr);
}

/**
 * Send only plain data and transferable TypedArrays through IPC.
 * Clone each branch independently because MDZ forbids YAML aliases.
 * Cycles and engine instances use their display text.
 */
function plainValue(
  value: unknown,
  transferList: ArrayBuffer[],
  seenBuffers: Set<ArrayBuffer>,
  retainOriginal: boolean,
  ancestors = new WeakSet<object>()
): unknown {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return value;
  if (typeof value === 'number') return value;
  if (typeof value !== 'object' || ancestors.has(value)) return undefined;

  if (isTransferableTypedArray(value)) {
    const canZeroCopy =
      !retainOriginal &&
      value.buffer instanceof ArrayBuffer &&
      value.byteOffset === 0 &&
      value.byteLength === value.buffer.byteLength &&
      !seenBuffers.has(value.buffer);
    if (canZeroCopy) {
      seenBuffers.add(value.buffer);
      transferList.push(value.buffer);
      return value;
    }
    const copy = cloneTypedArray(value);
    if (copy.buffer instanceof ArrayBuffer) {
      seenBuffers.add(copy.buffer);
      transferList.push(copy.buffer);
    }
    return copy;
  }

  const prototype: unknown = Object.getPrototypeOf(value);
  if (!Array.isArray(value) && prototype !== Object.prototype && prototype !== null) {
    return undefined;
  }

  ancestors.add(value);
  const data = Array.isArray(value)
    ? value.map((item) => plainValue(item, transferList, seenBuffers, retainOriginal, ancestors))
    : Object.fromEntries(
        Object.entries(value).map(([key, item]) => [
          key,
          plainValue(item, transferList, seenBuffers, retainOriginal, ancestors),
        ])
      );
  ancestors.delete(value);
  return Object.values(data).includes(undefined) ? undefined : data;
}

function estimatePayloadBytes(value: unknown): number {
  if (value === null || value === undefined) return 4;
  if (typeof value === 'string') return Buffer.byteLength(value) + 2;
  if (typeof value === 'number') return 16;
  if (typeof value === 'boolean') return 5;
  if (ArrayBuffer.isView(value)) return value.byteLength;
  if (Array.isArray(value)) {
    let total = 2;
    for (const item of value) total += estimatePayloadBytes(item) + 1;
    return total;
  }
  if (typeof value === 'object') {
    let total = 2;
    for (const [k, v] of Object.entries(value)) {
      if (v === undefined) continue;
      total += Buffer.byteLength(k) + 4 + estimatePayloadBytes(v);
    }
    return total;
  }
  return 0;
}

interface CachedCellEntry {
  hash: string;
  rawOutput: unknown;
  status: Result['status'];
  error?: string;
  formattedOutput?: string;
  type: Cell['type'];
  durationMs?: number;
  backend?: WorkbookBackendPreference;
}

type SessionCache = Map<string, CachedCellEntry>;

// Bounded per-session incremental cache; never shared across distinct sessionKeys
// and never consulted when `sessionKey` is omitted.
const sessionCaches = new Map<string, SessionCache>();

function getSessionCache(sessionKey: string): SessionCache {
  const existing = sessionCaches.get(sessionKey);
  if (existing) {
    sessionCaches.delete(sessionKey);
    sessionCaches.set(sessionKey, existing);
    return existing;
  }
  if (sessionCaches.size >= MAX_SESSIONS) {
    const oldest = sessionCaches.keys().next().value;
    if (oldest !== undefined) sessionCaches.delete(oldest);
  }
  const created: SessionCache = new Map();
  sessionCaches.set(sessionKey, created);
  return created;
}

function computeCellHashes(
  workbook: Workbook,
  executionOrder: readonly string[],
  activeBackend: WorkbookBackendPreference
): Map<string, string> {
  const byId = new Map(workbook.cells.map((c) => [c.id, c]));
  const hashes = new Map<string, string>();
  const coordsKey = workbook.runtime.coordinates ? workbook.runtime.coordinates.join(',') : '';

  for (const id of executionOrder) {
    const cell = byId.get(id);
    if (!cell) continue;
    const h = createHash('sha256');
    h.update(workbook.version);
    h.update('\0');
    h.update(activeBackend);
    h.update('\0');
    h.update(coordsKey);
    h.update('\0');
    h.update(cell.id);
    h.update('\0');
    h.update(cell.type);
    h.update('\0');
    h.update(cell.content);
    for (const dep of cell.dependsOn ?? []) {
      h.update('\0dep:');
      h.update(dep);
      h.update('=');
      h.update(hashes.get(dep) ?? 'missing');
    }
    hashes.set(id, h.digest('hex'));
  }

  return hashes;
}

function isFlatNumericArray(value: unknown): value is number[] {
  return Array.isArray(value) && value.length > 0 && value.every((x) => typeof x === 'number');
}

function maybePromoteTransferable(rawOutput: unknown, cell: Cell | undefined): unknown {
  if (!cell || !isFlatNumericArray(rawOutput)) return rawOutput;
  const fmt = typeof cell.display?.format === 'string' ? cell.display.format.toLowerCase() : '';
  if (fmt === 'float32') return new Float32Array(rawOutput);
  if (fmt === 'uint8') return new Uint8Array(rawOutput);
  if (fmt === 'float64' || cell.metadata?.transferable === true) {
    return new Float64Array(rawOutput);
  }
  return rawOutput;
}

function formatTypedResult(
  id: string,
  type: Cell['type'],
  status: Result['status'],
  rawOutput: unknown,
  error: string | undefined,
  durationMs: number | undefined,
  backend: WorkbookBackendPreference | undefined,
  transferList: ArrayBuffer[],
  seenBuffers: Set<ArrayBuffer>,
  retainOriginal: boolean,
  cell?: Cell
): Result {
  const result: Result = { id, type, status };
  if (error !== undefined) result.error = error;
  if (durationMs !== undefined) result.durationMs = durationMs;
  if (backend !== undefined) result.backend = backend;
  if (rawOutput !== undefined) {
    result.output = formatResult(rawOutput);
    const candidate = maybePromoteTransferable(rawOutput, cell);
    const retain = retainOriginal && candidate === rawOutput;
    const value = plainValue(candidate, transferList, seenBuffers, retain);
    if (value !== undefined) result.value = value;
  }
  return result;
}

const port = parentPort;
if (!port) throw new Error('Workbench evaluator must run in a worker');

port.on('message', async (request: WorkerRequest) => {
  const { workbook, only, backend, incremental, sessionKey, parallel, cachedOutputs } = request;

  let response: WorkerReply;
  const transferList: ArrayBuffer[] = [];
  const seenBuffers = new Set<ArrayBuffer>();
  const cellsById = new Map(workbook.cells.map((c) => [c.id, c]));

  try {
    const requestedBackend = backend ?? workbook.runtime?.backend;
    const backendDiag =
      requestedBackend !== undefined
        ? await configureBackend(requestedBackend)
        : getBackendDiagnostics();

    const useSessionCache =
      typeof sessionKey === 'string' && sessionKey.length > 0 && incremental !== false;

    const executor = createExecutor(workbook, { backend: backendDiag.active });

    if (useSessionCache) {
      const cache = getSessionCache(sessionKey);
      const graph = buildDependencyGraph(workbook.cells);
      const currentIds = new Set(workbook.cells.map((c) => c.id));
      for (const staleId of cache.keys()) {
        if (!currentIds.has(staleId)) cache.delete(staleId);
      }

      const hashes = computeCellHashes(workbook, graph.executionOrder, backendDiag.active);
      let targetOrder = graph.executionOrder;
      if (only !== undefined) {
        const allowed = new Set(getAncestors(graph, only));
        targetOrder = targetOrder.filter((id) => allowed.has(id));
      }

      const seeded = new Map<string, unknown>();
      if (cachedOutputs) {
        for (const [k, v] of Object.entries(cachedOutputs)) {
          seeded.set(k, v);
        }
      }

      const runIds = new Set<string>();
      const cachedIds = new Set<string>();

      for (const id of targetOrder) {
        const expectedHash = hashes.get(id);
        const entry = expectedHash ? cache.get(id) : undefined;
        if (
          entry &&
          entry.hash === expectedHash &&
          (entry.status === 'success' || entry.status === 'pass')
        ) {
          seeded.set(id, entry.rawOutput);
          cachedIds.add(id);
        } else {
          runIds.add(id);
        }
      }

      if (seeded.size > 0) {
        executor.seedOutputs(seeded);
      }

      const report =
        runIds.size > 0
          ? await executor.runReport({
              only,
              runIds,
              parallel: parallel ?? workbook.runtime.parallel,
              backend: backendDiag.active,
            })
          : { ok: true, cells: [] };

      // Check for workbook-level preflight errors (cycles / dangling deps)
      const workbookErr = report.cells.find((c) => c.id === '(workbook)');
      if (workbookErr) {
        const cells: Result[] = [
          {
            id: workbookErr.id,
            type: workbookErr.type,
            status: workbookErr.status,
            error: workbookErr.error,
            durationMs: workbookErr.durationMs,
            backend: workbookErr.backend,
          },
        ];
        response = {
          ok: true,
          report: { ok: false, cells, backend: backendDiag, cachedCount: 0 },
        };
      } else {
        const freshById = new Map(report.cells.map((c) => [c.id, c]));
        for (const fresh of report.cells) {
          const hash = hashes.get(fresh.id);
          if (!hash) continue;
          if (fresh.status === 'success' || fresh.status === 'pass') {
            cache.set(fresh.id, {
              hash,
              rawOutput: fresh.output,
              status: fresh.status,
              error: fresh.error,
              type: fresh.type,
              durationMs: fresh.durationMs,
              backend: fresh.backend ?? backendDiag.active,
            });
          } else {
            cache.delete(fresh.id);
          }
        }

        const cells: Result[] = [];
        for (const id of targetOrder) {
          const fresh = freshById.get(id);
          if (fresh) {
            cells.push(
              formatTypedResult(
                fresh.id,
                fresh.type,
                fresh.status,
                fresh.output,
                fresh.error,
                fresh.durationMs,
                fresh.backend ?? backendDiag.active,
                transferList,
                seenBuffers,
                true,
                cellsById.get(fresh.id)
              )
            );
          } else {
            const hit = cache.get(id);
            if (hit) {
              cells.push(
                formatTypedResult(
                  id,
                  hit.type,
                  hit.status,
                  hit.rawOutput,
                  hit.error,
                  0,
                  hit.backend ?? backendDiag.active,
                  transferList,
                  seenBuffers,
                  true,
                  cellsById.get(id)
                )
              );
            }
          }
        }

        const ok = cells.every((c) => c.status === 'success' || c.status === 'pass');
        response = {
          ok: true,
          report: {
            ok,
            cells,
            backend: backendDiag,
            cachedCount: cachedIds.size,
          },
        };
      }
    } else {
      // Non-session runs always execute in a completely fresh, isolated scope.
      let runIds: Set<string> | undefined;
      if (cachedOutputs) {
        const seeded = new Map<string, unknown>(Object.entries(cachedOutputs));
        executor.seedOutputs(seeded);
        const graph = buildDependencyGraph(workbook.cells);
        let targetOrder = graph.executionOrder;
        if (only !== undefined) {
          const allowed = new Set(getAncestors(graph, only));
          targetOrder = targetOrder.filter((id) => allowed.has(id));
        }
        runIds = new Set(
          targetOrder.filter(
            (id) => !Object.prototype.hasOwnProperty.call(cachedOutputs, id) || id === only
          )
        );
      }
      const report = await executor.runReport({
        only,
        runIds,
        parallel: parallel ?? workbook.runtime.parallel,
        backend: backendDiag.active,
      });
      const cells: Result[] = report.cells.map((cell) =>
        formatTypedResult(
          cell.id,
          cell.type,
          cell.status,
          cell.output,
          cell.error,
          cell.durationMs,
          cell.backend ?? backendDiag.active,
          transferList,
          seenBuffers,
          false,
          cellsById.get(cell.id)
        )
      );
      response = {
        ok: true,
        report: {
          ok: report.ok,
          cells,
          backend: backendDiag,
          cachedCount: 0,
        },
      };
    }

    if (estimatePayloadBytes(response) > MAX_RESPONSE_BYTES) {
      throw new Error('Results exceed 4 MiB. Run a smaller selection.');
    }
  } catch (error) {
    transferList.length = 0;
    response = { ok: false, error: error instanceof Error ? error.message : String(error) };
  }

  if (transferList.length > 0) {
    port.postMessage(response, transferList);
  } else {
    port.postMessage(response);
  }
});
