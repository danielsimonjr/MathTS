import { createHash } from 'node:crypto';
import { Worker } from 'node:worker_threads';
import type { Cell } from '@danielsimonjr/mathts-workbook';
import { buildDependencyGraphDot } from './graph-source.mjs';
import { sanitizeSvg } from './safe-svg.mjs';

import type {
  CadInputType,
  ChemistryInputType,
  SciEngOutputFormat,
  SciEngWorkerKind,
  SciEngWorkerReply,
  SciEngWorkerRequest,
} from './scieng-worker.mjs';

export { buildDependencyGraphDot, sanitizeSvg };
export type { CadInputType, ChemistryInputType, SciEngOutputFormat, SciEngWorkerKind };

/** Diagram input types accepted by {@link renderSciEngDiagram}. */
export type SciEngDiagramType =
  | 'dot'
  | 'smiles'
  | 'mol'
  | 'sdf'
  | 'cad'
  | 'stl'
  | 'step'
  | 'brep'
  | 'obj'
  | 'ply'
  | 'mathml'
  | 'equation';

/** Specification for a `renderer: sciengjs` visualization cell or standalone render call. */
export interface SciEngDiagramSpec {
  renderer?: 'sciengjs';
  type: SciEngDiagramType;
  source: string | Uint8Array;
  format?: SciEngOutputFormat;
  scale?: number;
}

/** Configuration for {@link SciEngRenderPool}. */
export interface SciEngPoolOptions {
  /** Maximum cached render payloads retained in the LRU cache (default `128`). */
  maxCacheEntries?: number;
  /** Maximum concurrent in-flight SciEngJS render jobs (default `4`, clamped to `1`–`16`). */
  maxConcurrency?: number;
  /** Per-request timeout in milliseconds (default `30_000`). */
  timeoutMs?: number;
  /** Worker V8 old-generation heap cap in MiB (default `384`). */
  maxOldGenerationSizeMb?: number;
  /** Override worker script URL (defaults to sibling `./scieng-worker.mjs`). */
  workerUrl?: URL;
}

/** Cache and lifecycle telemetry for {@link SciEngRenderPool}. */
export interface SciEngPoolStats {
  hits: number;
  misses: number;
  renders: number;
  errors: number;
  aborts: number;
  workerSpawns: number;
  cacheSize: number;
  maxCacheEntries: number;
  workerAlive: boolean;
}

/** Output payload returned by SciEngJS rendering helpers. */
export interface SciEngRenderOutput {
  format: SciEngOutputFormat;
  mime: string;
  backend: string;
  /** Sanitized inline SVG for `'svg'`, base64 data URL for `'png'`, or JSON text for `'json'`. */
  data: string;
  byteLength: number;
  cached: boolean;
  warnings: string[];
}

/** Options for {@link renderInlineEquation}. */
export interface InlineEquationOptions {
  format?: 'svg' | 'png';
  scale?: number;
  signal?: AbortSignal;
  pool?: SciEngRenderPool;
}

/** Optional per-cell execution status for dependency graph styling. */
export type CellGraphStatus = 'ok' | 'stale' | 'error' | 'pass' | 'fail' | 'idle';

/** Graphviz rank direction for {@link renderDependencyGraph}. */
export type GraphRankDir = 'TB' | 'LR' | 'BT' | 'RL';

/** Options for {@link renderDependencyGraph}. */
export interface DependencyGraphOptions {
  format?: SciEngOutputFormat;
  scale?: number;
  rankdir?: GraphRankDir;
  /** Annotate nodes with safe, allowlisted shapes & colors by cell type/status (default `true`). */
  annotate?: boolean;
  statusById?: Readonly<Record<string, CellGraphStatus>>;
  signal?: AbortSignal;
  pool?: SciEngRenderPool;
}

/** Output returned by {@link renderDependencyGraph}. */
export interface DependencyGraphOutput extends SciEngRenderOutput {
  /** Exact Graphviz DOT source passed to SciEngJS `@viz-js/viz`. */
  dot: string;
  nodeCount: number;
  edgeCount: number;
}

/** Options for {@link renderSciEngDiagram}. */
export interface SciEngDiagramOptions {
  signal?: AbortSignal;
  pool?: SciEngRenderPool;
}

/** Metadata returned by {@link validatePng}. */
export interface ValidatedPngInfo {
  width: number;
  height: number;
  byteLength: number;
}

const MAX_OUTPUT_BYTES = 1024 * 1024;
const MAX_PNG_PIXELS = 4_000_000;
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] as const;
/**
 * Validate PNG bytes for the exact 8-byte PNG signature, <= 1 MiB byte size,
 * and positive IHDR dimensions within 4,000,000 pixels.
 */
export function validatePng(bytes: Uint8Array): ValidatedPngInfo {
  if (
    !(bytes instanceof Uint8Array) ||
    bytes.byteLength < 24 ||
    bytes.byteLength > MAX_OUTPUT_BYTES
  ) {
    throw new Error('PNG output is missing or exceeds the 1 MiB workbench limit.');
  }
  for (let i = 0; i < PNG_SIGNATURE.length; i++) {
    if (bytes[i] !== PNG_SIGNATURE[i]) {
      throw new Error('PNG output does not have a valid PNG signature.');
    }
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const width = view.getUint32(16, false);
  const height = view.getUint32(20, false);
  if (width === 0 || height === 0 || width * height > MAX_PNG_PIXELS) {
    throw new Error('PNG dimensions exceed the 4,000,000 pixel workbench limit.');
  }
  return { width, height, byteLength: bytes.byteLength };
}

interface Waiter {
  cachedOnResolve: boolean;
  signal?: AbortSignal;
  resolve: (value: SciEngRenderOutput) => void;
  reject: (error: Error) => void;
  onAbort?: () => void;
}

interface QueuedJob {
  request: Omit<SciEngWorkerRequest, 'id'>;
  cacheKey: string;
  signal?: AbortSignal;
  resolve: (value: SciEngRenderOutput) => void;
  reject: (error: Error) => void;
  onQueuedAbort?: () => void;
}

interface InFlightJob {
  id: number;
  cacheKey: string;
  waiters: Waiter[];
  timer: ReturnType<typeof setTimeout>;
  settled: boolean;
}

type CachedEntry = Omit<SciEngRenderOutput, 'cached'>;

function computeCacheKey(request: Omit<SciEngWorkerRequest, 'id'>): string {
  const hash = createHash('sha256');
  hash.update(request.kind);
  hash.update('\0');
  hash.update(request.inputType ?? '');
  hash.update('\0');
  hash.update(request.format);
  hash.update('\0');
  hash.update(String(request.format === 'png' ? (request.scale ?? 2) : 1));
  hash.update('\0');
  if (typeof request.source === 'string') {
    hash.update('s:');
    hash.update(request.source);
  } else {
    hash.update('b:');
    hash.update(request.source);
  }
  return hash.digest('hex');
}

/**
 * Persistent warm worker pool for offline SciEngJS rendering with `unref()` idle semantics,
 * bounded concurrent dispatch, in-flight request coalescing, SHA-256 LRU caching,
 * `AbortSignal` cancellation, and telemetry.
 */
export class SciEngRenderPool {
  private readonly maxCacheEntries: number;
  private readonly maxConcurrency: number;
  private readonly timeoutMs: number;
  private readonly maxOldGenerationSizeMb: number;
  private readonly workerUrl: URL;
  private readonly cache = new Map<string, CachedEntry>();
  private readonly queue: QueuedJob[] = [];
  private readonly inFlight = new Map<number, InFlightJob>();
  private readonly inFlightByKey = new Map<string, InFlightJob>();

  private worker?: Worker;
  private disposed = false;
  private nextId = 1;

  private hits = 0;
  private misses = 0;
  private renders = 0;
  private errors = 0;
  private aborts = 0;
  private workerSpawns = 0;

  constructor(options?: SciEngPoolOptions) {
    this.maxCacheEntries = Math.max(1, Math.floor(options?.maxCacheEntries ?? 128));
    this.maxConcurrency = Math.min(16, Math.max(1, Math.floor(options?.maxConcurrency ?? 4)));
    this.timeoutMs = Math.max(1_000, Math.floor(options?.timeoutMs ?? 30_000));
    this.maxOldGenerationSizeMb = Math.max(64, Math.floor(options?.maxOldGenerationSizeMb ?? 384));
    this.workerUrl = options?.workerUrl ?? new URL('./scieng-worker.mjs', import.meta.url);
  }

  /** Return cache hit/miss and worker lifecycle telemetry. */
  stats(): SciEngPoolStats {
    return {
      hits: this.hits,
      misses: this.misses,
      renders: this.renders,
      errors: this.errors,
      aborts: this.aborts,
      workerSpawns: this.workerSpawns,
      cacheSize: this.cache.size,
      maxCacheEntries: this.maxCacheEntries,
      workerAlive: this.worker !== undefined,
    };
  }

  /** Clear cached entries while keeping the warm worker alive. */
  clearCache(): void {
    this.cache.clear();
  }

  /** Execute a SciEngJS render request using the warm worker and LRU cache. */
  render(
    request: Omit<SciEngWorkerRequest, 'id'>,
    signal?: AbortSignal
  ): Promise<SciEngRenderOutput> {
    if (this.disposed) {
      return Promise.reject(new Error('SciEngJS render pool has been disposed.'));
    }
    if (signal?.aborted) {
      this.aborts++;
      return Promise.reject(new Error('SciEngJS render cancelled.'));
    }

    const key = computeCacheKey(request);
    const cached = this.getCached(key);
    if (cached !== undefined) {
      this.hits++;
      return Promise.resolve({ ...cached, cached: true });
    }

    // Coalesce duplicate concurrent requests for the same uncached key.
    const existing = this.inFlightByKey.get(key);
    if (existing && !existing.settled) {
      return new Promise<SciEngRenderOutput>((resolve, reject) => {
        this.attachWaiter(existing, { cachedOnResolve: true, signal, resolve, reject });
      });
    }

    this.misses++;
    return new Promise<SciEngRenderOutput>((resolve, reject) => {
      const job: QueuedJob = { request, cacheKey: key, signal, resolve, reject };
      if (signal) {
        const onQueuedAbort = () => {
          const idx = this.queue.indexOf(job);
          if (idx !== -1) {
            this.queue.splice(idx, 1);
            this.aborts++;
            reject(new Error('SciEngJS render cancelled.'));
          }
        };
        job.onQueuedAbort = onQueuedAbort;
        signal.addEventListener('abort', onQueuedAbort, { once: true });
      }
      this.queue.push(job);
      this.drain();
    });
  }

  /** Reject pending work and terminate the underlying worker cleanly. */
  async dispose(): Promise<void> {
    this.disposed = true;
    const disposedErr = new Error('SciEngJS render pool has been disposed.');
    while (this.queue.length > 0) {
      const job = this.queue.shift();
      if (!job) continue;
      if (job.onQueuedAbort) job.signal?.removeEventListener('abort', job.onQueuedAbort);
      job.reject(disposedErr);
    }
    for (const active of [...this.inFlight.values()]) {
      this.failInFlightJob(active, disposedErr, false);
    }
    const worker = this.worker;
    this.worker = undefined;
    if (worker) {
      try {
        await worker.terminate();
      } catch {
        // Ignore errors when worker already stopped.
      }
    }
  }

  private getCached(key: string): CachedEntry | undefined {
    const entry = this.cache.get(key);
    if (!entry) return undefined;
    this.cache.delete(key);
    this.cache.set(key, entry);
    return entry;
  }

  private setCached(key: string, entry: CachedEntry): void {
    if (this.cache.has(key)) {
      this.cache.delete(key);
    } else if (this.cache.size >= this.maxCacheEntries) {
      const oldest = this.cache.keys().next().value;
      if (oldest !== undefined) this.cache.delete(oldest);
    }
    this.cache.set(key, entry);
  }

  private attachWaiter(active: InFlightJob, waiter: Waiter): void {
    if (waiter.signal) {
      const onAbort = () => {
        if (active.settled) return;
        const idx = active.waiters.indexOf(waiter);
        if (idx === -1) return;
        active.waiters.splice(idx, 1);
        this.aborts++;
        waiter.reject(new Error('SciEngJS render cancelled.'));
        if (active.waiters.length === 0) {
          this.cancelInFlightJob(active);
        }
      };
      waiter.onAbort = onAbort;
      waiter.signal.addEventListener('abort', onAbort, { once: true });
    }
    active.waiters.push(waiter);
  }

  private clearWaiterListeners(active: InFlightJob): void {
    for (const w of active.waiters) {
      if (w.onAbort) {
        w.signal?.removeEventListener('abort', w.onAbort);
        w.onAbort = undefined;
      }
    }
  }

  private cancelInFlightJob(active: InFlightJob): void {
    if (active.settled) return;
    active.settled = true;
    clearTimeout(active.timer);
    this.clearWaiterListeners(active);
    this.inFlight.delete(active.id);
    if (this.inFlightByKey.get(active.cacheKey) === active) {
      this.inFlightByKey.delete(active.cacheKey);
    }
    this.errors++;
    if (this.inFlight.size === 0) {
      // No other jobs share this worker: terminate to immediately halt runaway work.
      this.terminateWorkerAndDrain();
    } else {
      this.drain();
    }
  }

  private resolveInFlightJob(active: InFlightJob, entry: CachedEntry): void {
    if (active.settled) return;
    active.settled = true;
    clearTimeout(active.timer);
    this.clearWaiterListeners(active);
    this.inFlight.delete(active.id);
    if (this.inFlightByKey.get(active.cacheKey) === active) {
      this.inFlightByKey.delete(active.cacheKey);
    }

    this.renders++;
    this.setCached(active.cacheKey, entry);
    for (const w of active.waiters) {
      if (w.cachedOnResolve) this.hits++;
      w.resolve({ ...entry, cached: w.cachedOnResolve });
    }
    active.waiters.length = 0;

    if (this.inFlight.size === 0 && this.queue.length === 0) {
      this.worker?.unref();
    } else {
      this.drain();
    }
  }

  private failInFlightJob(active: InFlightJob, error: Error, countError = true): void {
    if (active.settled) return;
    active.settled = true;
    clearTimeout(active.timer);
    this.clearWaiterListeners(active);
    this.inFlight.delete(active.id);
    if (this.inFlightByKey.get(active.cacheKey) === active) {
      this.inFlightByKey.delete(active.cacheKey);
    }
    if (countError) this.errors++;
    const waiters = active.waiters.splice(0);
    for (const w of waiters) {
      w.reject(error);
    }
    if (this.inFlight.size === 0 && this.queue.length === 0) {
      this.worker?.unref();
    }
  }

  private failAllInFlightOnWorker(worker: Worker, error: Error): void {
    const isCurrent = this.worker === worker;
    if (isCurrent) this.worker = undefined;
    for (const active of [...this.inFlight.values()]) {
      this.failInFlightJob(active, error, true);
    }
    void worker.terminate().catch(() => {});
    if (!this.disposed && this.queue.length > 0) {
      this.drain();
    }
  }

  private terminateWorkerAndDrain(): void {
    const worker = this.worker;
    this.worker = undefined;
    if (worker) {
      void worker.terminate().catch(() => {});
    }
    if (!this.disposed && this.queue.length > 0) {
      this.drain();
    }
  }

  private acquireWorker(): Worker {
    if (this.worker) return this.worker;
    const worker = new Worker(this.workerUrl, {
      resourceLimits: { maxOldGenerationSizeMb: this.maxOldGenerationSizeMb },
    });
    this.workerSpawns++;

    worker.on('message', (raw: unknown) => {
      if (this.worker !== worker) return;
      if (!raw || typeof raw !== 'object') {
        this.failAllInFlightOnWorker(
          worker,
          new Error('SciEngJS worker returned an invalid message.')
        );
        return;
      }
      const msg = raw as SciEngWorkerReply;
      const active = this.inFlight.get(msg.id);
      if (!active) return; // Late reply for a cancelled or timed-out job.
      if (!msg.ok) {
        this.failInFlightJob(active, new Error(msg.error || 'SciEngJS render failed.'), true);
        this.drain();
        return;
      }
      if (!(msg.bytes instanceof Uint8Array)) {
        this.failAllInFlightOnWorker(worker, new Error('SciEngJS worker returned invalid bytes.'));
        return;
      }
      try {
        const payload = decodeAndValidateReply(msg);
        this.resolveInFlightJob(active, payload);
      } catch (err) {
        this.failInFlightJob(active, err instanceof Error ? err : new Error(String(err)), true);
        this.drain();
      }
    });

    worker.on('error', (err: Error) => {
      if (this.worker === worker) {
        this.failAllInFlightOnWorker(worker, err);
      }
    });

    worker.on('exit', () => {
      if (this.worker === worker) {
        this.failAllInFlightOnWorker(worker, new Error('SciEngJS worker stopped unexpectedly.'));
      }
    });

    worker.on('messageerror', () => {
      if (this.worker === worker) {
        this.failAllInFlightOnWorker(
          worker,
          new Error('SciEngJS worker sent an unreadable message.')
        );
      }
    });

    this.worker = worker;
    return worker;
  }

  private drain(): void {
    if (this.disposed) return;

    while (!this.disposed && this.inFlight.size < this.maxConcurrency && this.queue.length > 0) {
      const job = this.queue.shift();
      if (!job) break;

      if (job.onQueuedAbort) {
        job.signal?.removeEventListener('abort', job.onQueuedAbort);
        job.onQueuedAbort = undefined;
      }

      if (job.signal?.aborted) {
        this.aborts++;
        job.reject(new Error('SciEngJS render cancelled.'));
        continue;
      }

      // Re-check cache in case an earlier concurrent request populated the same key.
      const cached = this.getCached(job.cacheKey);
      if (cached !== undefined) {
        this.hits++;
        job.resolve({ ...cached, cached: true });
        continue;
      }

      // Coalesce with any already in-flight render of the exact same key.
      const existing = this.inFlightByKey.get(job.cacheKey);
      if (existing && !existing.settled) {
        this.attachWaiter(existing, {
          cachedOnResolve: true,
          signal: job.signal,
          resolve: job.resolve,
          reject: job.reject,
        });
        continue;
      }

      const worker = this.acquireWorker();
      worker.ref();

      const requestId = this.nextId++;
      const active: InFlightJob = {
        id: requestId,
        cacheKey: job.cacheKey,
        waiters: [],
        settled: false,
        timer: setTimeout(() => {
          this.failInFlightJob(active, new Error('SciEngJS render timed out.'), true);
          if (this.inFlight.size === 0) {
            this.terminateWorkerAndDrain();
          } else {
            this.drain();
          }
        }, this.timeoutMs),
      };

      this.inFlight.set(requestId, active);
      this.inFlightByKey.set(job.cacheKey, active);
      this.attachWaiter(active, {
        cachedOnResolve: false,
        signal: job.signal,
        resolve: job.resolve,
        reject: job.reject,
      });

      const message: SciEngWorkerRequest = { ...job.request, id: requestId };
      try {
        worker.postMessage(message);
      } catch (err) {
        this.failInFlightJob(active, err instanceof Error ? err : new Error(String(err)), true);
        if (this.inFlight.size === 0) {
          this.terminateWorkerAndDrain();
        }
      }
    }

    if (this.inFlight.size === 0 && this.queue.length === 0) {
      this.worker?.unref();
    }
  }
}

function decodeAndValidateReply(msg: Extract<SciEngWorkerReply, { ok: true }>): CachedEntry {
  const buf = Buffer.from(msg.bytes.buffer, msg.bytes.byteOffset, msg.bytes.byteLength);
  if (msg.format === 'png') {
    const info = validatePng(msg.bytes);
    return {
      format: 'png',
      mime: 'image/png',
      backend: msg.backend,
      data: 'data:image/png;base64,' + buf.toString('base64'),
      byteLength: info.byteLength,
      warnings: msg.warnings,
    };
  }
  if (msg.format === 'svg') {
    const svg = sanitizeSvg(buf.toString('utf8'));
    return {
      format: 'svg',
      mime: 'image/svg+xml',
      backend: msg.backend,
      data: svg,
      byteLength: msg.bytes.byteLength,
      warnings: msg.warnings,
    };
  }
  if (msg.bytes.byteLength === 0 || msg.bytes.byteLength > MAX_OUTPUT_BYTES) {
    throw new Error('JSON output exceeds the 1 MiB workbench limit.');
  }
  const text = buf.toString('utf8');
  JSON.parse(text);
  return {
    format: 'json',
    mime: 'application/json',
    backend: msg.backend,
    data: text,
    byteLength: msg.bytes.byteLength,
    warnings: msg.warnings,
  };
}

let defaultPool: SciEngRenderPool | undefined;

/** Return the shared default {@link SciEngRenderPool} instance. */
export function getDefaultSciEngPool(): SciEngRenderPool {
  if (!defaultPool) {
    defaultPool = new SciEngRenderPool();
  }
  return defaultPool;
}

/** Dispose the shared default {@link SciEngRenderPool} instance cleanly. */
export async function disposeSciEngPool(): Promise<void> {
  const pool = defaultPool;
  defaultPool = undefined;
  if (pool) await pool.dispose();
}

/**
 * Render a MathTS expression to safe inline SVG (default) or PNG data URL via SciEngJS,
 * without evaluating the expression and with SHA-256 LRU caching.
 */
export async function renderInlineEquation(
  source: string,
  options?: InlineEquationOptions
): Promise<SciEngRenderOutput> {
  const format = options?.format ?? 'svg';
  if (format !== 'svg' && format !== 'png') {
    throw new Error('Inline equation format must be "svg" or "png".');
  }
  const pool = options?.pool ?? getDefaultSciEngPool();
  return pool.render(
    {
      kind: 'equation',
      source,
      format,
      scale: format === 'png' ? (options?.scale ?? 2) : undefined,
    },
    options?.signal
  );
}

/**
 * Build and render the live workbook cell dependency graph offline via SciEngJS (`@viz-js/viz`).
 */
export async function renderDependencyGraph(
  cells: Cell[],
  options?: DependencyGraphOptions
): Promise<DependencyGraphOutput> {
  const { dot, nodeCount, edgeCount } = buildDependencyGraphDot(cells, {
    rankdir: options?.rankdir,
    annotate: options?.annotate,
    statusById: options?.statusById,
  });
  const format = options?.format ?? 'svg';
  const pool = options?.pool ?? getDefaultSciEngPool();
  const output = await pool.render(
    {
      kind: 'graphviz',
      source: dot,
      format,
      scale: format === 'png' ? (options?.scale ?? 2) : undefined,
    },
    options?.signal
  );
  return { ...output, dot, nodeCount, edgeCount };
}

/**
 * Render a `renderer: sciengjs` visualization cell (`dot`, `smiles`, `mol`, `sdf`, `cad`,
 * `stl`, `step`, `brep`, `obj`, `ply`, `mathml`, `equation`) offline via SciEngJS.
 */
export async function renderSciEngDiagram(
  spec: SciEngDiagramSpec,
  options?: SciEngDiagramOptions
): Promise<SciEngRenderOutput> {
  if (!spec || typeof spec !== 'object') {
    throw new Error('SciEngJS diagram specification must be an object.');
  }
  if (spec.renderer !== undefined && spec.renderer !== 'sciengjs') {
    throw new Error(`Unsupported diagram renderer: ${String(spec.renderer)}`);
  }

  const format: SciEngOutputFormat = spec.format ?? 'svg';
  const pool = options?.pool ?? getDefaultSciEngPool();
  let request: Omit<SciEngWorkerRequest, 'id'>;

  switch (spec.type) {
    case 'equation':
      request = { kind: 'equation', source: spec.source, format, scale: spec.scale };
      break;
    case 'mathml':
      request = { kind: 'mathml', source: spec.source, format, scale: spec.scale };
      break;
    case 'dot':
      request = { kind: 'graphviz', source: spec.source, format, scale: spec.scale };
      break;
    case 'smiles':
    case 'mol':
    case 'sdf':
      request = {
        kind: 'chemistry',
        inputType: spec.type,
        source: spec.source,
        format,
        scale: spec.scale,
      };
      break;
    case 'cad':
    case 'stl':
    case 'step':
    case 'brep':
    case 'obj':
    case 'ply':
      request = {
        kind: 'cad',
        inputType: spec.type,
        source: spec.source,
        format,
        scale: spec.scale,
      };
      break;
    default:
      throw new Error(`Unsupported SciEngJS diagram type: ${String(spec.type)}`);
  }

  return pool.render(request, options?.signal);
}
