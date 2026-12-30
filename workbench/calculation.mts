import { isUnit } from '@danielsimonjr/mathts-core';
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

const encoder = new TextEncoder();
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
  if (Array.isArray(value)) {
    const out = new Array<unknown>(value.length);
    for (let i = 0; i < value.length; i++) {
      const converted = plainValue(value[i], transferList, seenBuffers, retainOriginal, ancestors);
      if (converted === undefined) {
        ancestors.delete(value);
        return undefined;
      }
      out[i] = converted;
    }
    ancestors.delete(value);
    return out;
  }

  const out: Record<string, unknown> = {};
  for (const key in value) {
    if (!Object.prototype.hasOwnProperty.call(value, key)) continue;
    const converted = plainValue(
      (value as Record<string, unknown>)[key],
      transferList,
      seenBuffers,
      retainOriginal,
      ancestors
    );
    if (converted === undefined) {
      ancestors.delete(value);
      return undefined;
    }
    out[key] = converted;
  }
  ancestors.delete(value);
  return out;
}

function estimatePayloadBytes(value: unknown): number {
  if (value === null || value === undefined) return 4;
  if (typeof value === 'string') return encoder.encode(value).byteLength + 2;
  if (typeof value === 'number') return 16;
  if (typeof value === 'boolean') return 5;
  if (ArrayBuffer.isView(value)) return value.byteLength;
  if (Array.isArray(value)) {
    let total = 2;
    for (let i = 0; i < value.length; i++) total += estimatePayloadBytes(value[i]) + 1;
    return total;
  }
  if (typeof value === 'object') {
    let total = 2;
    for (const key in value) {
      if (!Object.prototype.hasOwnProperty.call(value, key)) continue;
      const v = (value as Record<string, unknown>)[key];
      if (v === undefined) continue;
      total += encoder.encode(key).byteLength + 4 + estimatePayloadBytes(v);
    }
    return total;
  }
  return 0;
}

interface CachedCellEntry {
  revision: number;
  version: string;
  activeBackend: WorkbookBackendPreference;
  coordsKey: string;
  type: Cell['type'];
  content: string;
  dependsOn: readonly string[];
  depRevisions: readonly number[];
  displayFormat: string;
  transferableMeta: boolean;
  rawOutput: unknown;
  status: Result['status'];
  error?: string;
  formattedOutput?: string;
  cachedPlainValue?: unknown;
  hasTransferable: boolean;
  estimatedResultBytes: number;
  durationMs?: number;
  backend?: WorkbookBackendPreference;
}

type SessionCache = Map<string, CachedCellEntry>;

// Bounded per-session incremental cache; never shared across distinct sessionKeys
// and never consulted when `sessionKey` is omitted.
const sessionCaches = new Map<string, SessionCache>();
let nextCacheRevision = 1;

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

function cellDisplayFormat(cell: Cell | undefined): string {
  return typeof cell?.display?.format === 'string' ? cell.display.format.toLowerCase() : '';
}

function cellTransferableMeta(cell: Cell | undefined): boolean {
  return cell?.metadata?.transferable === true;
}

function isCacheHit(
  entry: CachedCellEntry | undefined,
  cell: Cell,
  version: string,
  activeBackend: WorkbookBackendPreference,
  coordsKey: string,
  cache: SessionCache,
  cachedIds: ReadonlySet<string>
): entry is CachedCellEntry {
  if (!entry) return false;
  if (entry.status !== 'success' && entry.status !== 'pass') return false;
  if (
    entry.version !== version ||
    entry.activeBackend !== activeBackend ||
    entry.coordsKey !== coordsKey ||
    entry.type !== cell.type ||
    entry.content !== cell.content ||
    entry.displayFormat !== cellDisplayFormat(cell) ||
    entry.transferableMeta !== cellTransferableMeta(cell)
  ) {
    return false;
  }
  const deps = cell.dependsOn;
  const depLen = deps ? deps.length : 0;
  if (entry.dependsOn.length !== depLen) return false;
  for (let i = 0; i < depLen; i++) {
    const depId = deps![i]!;
    if (entry.dependsOn[i] !== depId) return false;
    if (!cachedIds.has(depId)) return false;
    const depEntry = cache.get(depId);
    if (!depEntry || depEntry.revision !== entry.depRevisions[i]) return false;
  }
  return true;
}

function isFlatNumericArray(value: unknown): value is number[] {
  if (!Array.isArray(value) || value.length === 0) return false;
  for (let i = 0; i < value.length; i++) {
    if (typeof value[i] !== 'number') return false;
  }
  return true;
}

function maybePromoteTransferable(rawOutput: unknown, cell: Cell | undefined): unknown {
  if (!cell || !isFlatNumericArray(rawOutput)) return rawOutput;
  const fmt = cellDisplayFormat(cell);
  if (fmt === 'float32') return new Float32Array(rawOutput);
  if (fmt === 'uint8') return new Uint8Array(rawOutput);
  if (fmt === 'float64' || cellTransferableMeta(cell)) {
    return new Float64Array(rawOutput);
  }
  return rawOutput;
}

function numericUnit(value: unknown) {
  return (
    value !== null &&
    typeof value === 'object' &&
    isUnit(value) &&
    'value' in value &&
    typeof value.value === 'number'
  );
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
    if (numericUnit(rawOutput)) result.numericUnit = true;
    const candidate = maybePromoteTransferable(rawOutput, cell);
    const retain = retainOriginal && candidate === rawOutput;
    const value = plainValue(candidate, transferList, seenBuffers, retain);
    if (value !== undefined) result.value = value;
  }
  return result;
}

function formatCachedResult(
  id: string,
  hit: CachedCellEntry,
  transferList: ArrayBuffer[],
  seenBuffers: Set<ArrayBuffer>,
  cell: Cell | undefined
): Result {
  if (!hit.hasTransferable) {
    const result: Result = {
      id,
      type: hit.type,
      status: hit.status,
      durationMs: 0,
    };
    if (hit.error !== undefined) result.error = hit.error;
    if (hit.backend !== undefined) result.backend = hit.backend;
    if (hit.formattedOutput !== undefined) result.output = hit.formattedOutput;
    if (numericUnit(hit.rawOutput)) result.numericUnit = true;
    if (hit.cachedPlainValue !== undefined) result.value = hit.cachedPlainValue;
    return result;
  }
  return formatTypedResult(
    id,
    hit.type,
    hit.status,
    hit.rawOutput,
    hit.error,
    0,
    hit.backend,
    transferList,
    seenBuffers,
    true,
    cell
  );
}

/** Drop a closed browser tab's incremental results without trusting saved outputs. */
export function releaseSession(key: string) {
  sessionCaches.delete(key);
}

/** Shared by dedicated browser workers and the desktop worker thread. */
export async function executeRequest(request: WorkerRequest) {
  const { workbook, only, backend, incremental, sessionKey, parallel, cachedOutputs } = request;

  let response: WorkerReply;
  const transferList: ArrayBuffer[] = [];
  const seenBuffers = new Set<ArrayBuffer>();
  const cellsById = new Map<string, Cell>();
  for (let i = 0; i < workbook.cells.length; i++) {
    const c = workbook.cells[i]!;
    cellsById.set(c.id, c);
  }

  try {
    const requestedBackend = backend ?? workbook.runtime?.backend;
    const backendDiag =
      requestedBackend !== undefined
        ? await configureBackend(requestedBackend)
        : getBackendDiagnostics();

    const useSessionCache =
      typeof sessionKey === 'string' && sessionKey.length > 0 && incremental !== false;

    if (useSessionCache) {
      const cache = getSessionCache(sessionKey);
      const graph = buildDependencyGraph(workbook.cells);
      for (const staleId of cache.keys()) {
        if (!cellsById.has(staleId)) cache.delete(staleId);
      }

      const coordsKey = JSON.stringify(workbook.runtime.coordinates ?? null);
      let targetOrder = graph.executionOrder;
      if (only !== undefined) {
        const allowed = new Set(getAncestors(graph, only));
        targetOrder = targetOrder.filter((id) => allowed.has(id));
      }

      const runIds = new Set<string>();
      const cachedIds = new Set<string>();

      for (let i = 0; i < targetOrder.length; i++) {
        const id = targetOrder[i]!;
        const cell = cellsById.get(id);
        if (!cell) continue;
        const entry = cache.get(id);
        if (
          isCacheHit(entry, cell, workbook.version, backendDiag.active, coordsKey, cache, cachedIds)
        ) {
          cachedIds.add(id);
        } else {
          runIds.add(id);
        }
      }

      let report: {
        ok: boolean;
        cells: Array<{
          id: string;
          type: Cell['type'];
          status: Result['status'];
          output?: unknown;
          error?: string;
          durationMs?: number;
          backend?: WorkbookBackendPreference;
        }>;
      };

      if (runIds.size > 0) {
        const executor = createExecutor(workbook, { backend: backendDiag.active });
        const seeded = new Map<string, unknown>();
        if (cachedOutputs) {
          for (const k in cachedOutputs) {
            if (Object.prototype.hasOwnProperty.call(cachedOutputs, k)) {
              seeded.set(k, cachedOutputs[k]);
            }
          }
        }
        // Only seed direct dependencies required by cells that will actually run.
        for (const runId of runIds) {
          const deps = cellsById.get(runId)?.dependsOn;
          if (!deps) continue;
          for (let j = 0; j < deps.length; j++) {
            const depId = deps[j]!;
            // A verified session hit takes precedence over caller-supplied
            // outputs, which can describe an earlier state of the same cell.
            if (cachedIds.has(depId)) {
              seeded.set(depId, cache.get(depId)!.rawOutput);
            }
          }
        }
        if (seeded.size > 0) {
          executor.seedOutputs(seeded);
        }
        report = await executor.runReport({
          only,
          runIds,
          parallel: parallel ?? workbook.runtime.parallel,
          backend: backendDiag.active,
        });
      } else {
        report = { ok: true, cells: [] };
      }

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
        const freshById = new Map<string, (typeof report.cells)[number]>();
        for (let i = 0; i < report.cells.length; i++) {
          const fresh = report.cells[i]!;
          freshById.set(fresh.id, fresh);
        }

        const cells: Result[] = new Array<Result>(targetOrder.length);
        let cellOutIdx = 0;
        let totalEstimatedBytes = 256;
        let allOk = true;

        for (let i = 0; i < targetOrder.length; i++) {
          const id = targetOrder[i]!;
          const fresh = freshById.get(id);
          const cell = cellsById.get(id);
          if (fresh) {
            const transferCountBefore = transferList.length;
            const formatted = formatTypedResult(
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
              cell
            );
            const hasTransferable = transferList.length > transferCountBefore;
            const estBytes = estimatePayloadBytes(formatted);
            totalEstimatedBytes += estBytes;
            if (formatted.status !== 'success' && formatted.status !== 'pass') allOk = false;
            cells[cellOutIdx++] = formatted;

            if (cell && (fresh.status === 'success' || fresh.status === 'pass')) {
              const deps = cell.dependsOn ? [...cell.dependsOn] : [];
              const depRevisions = deps.map((d) => cache.get(d)?.revision ?? 0);
              cache.set(fresh.id, {
                revision: nextCacheRevision++,
                version: workbook.version,
                activeBackend: backendDiag.active,
                coordsKey,
                type: fresh.type,
                content: cell.content,
                dependsOn: deps,
                depRevisions,
                displayFormat: cellDisplayFormat(cell),
                transferableMeta: cellTransferableMeta(cell),
                rawOutput: fresh.output,
                status: fresh.status,
                error: fresh.error,
                formattedOutput: formatted.output,
                cachedPlainValue: hasTransferable ? undefined : formatted.value,
                hasTransferable,
                estimatedResultBytes: estBytes,
                durationMs: fresh.durationMs,
                backend: fresh.backend ?? backendDiag.active,
              });
            } else {
              cache.delete(fresh.id);
            }
          } else {
            const hit = cache.get(id);
            if (hit) {
              const formatted = formatCachedResult(id, hit, transferList, seenBuffers, cell);
              totalEstimatedBytes += hit.estimatedResultBytes;
              if (formatted.status !== 'success' && formatted.status !== 'pass') allOk = false;
              cells[cellOutIdx++] = formatted;
            }
          }
        }
        cells.length = cellOutIdx;

        response = {
          ok: true,
          report: {
            ok: allOk,
            cells,
            backend: backendDiag,
            cachedCount: cachedIds.size,
          },
        };

        if (totalEstimatedBytes > MAX_RESPONSE_BYTES) {
          throw new Error('Results exceed 4 MiB. Run a smaller selection.');
        }
      }
    } else {
      const executor = createExecutor(workbook, { backend: backendDiag.active });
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
      if (estimatePayloadBytes(response) > MAX_RESPONSE_BYTES) {
        throw new Error('Results exceed 4 MiB. Run a smaller selection.');
      }
    }
  } catch (error) {
    transferList.length = 0;
    response = { ok: false, error: error instanceof Error ? error.message : String(error) };
  }

  return { response, transferList };
}
