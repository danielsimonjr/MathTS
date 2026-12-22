/**
 * Browser-safe monitoring, structured scalar logging, TensorBoard-compatible
 * event collection, and per-generation genealogy tracing for symbolic regression.
 *
 * All loggers operate in-memory and/or via caller-supplied callbacks, with zero
 * `node:fs` imports so `@danielsimonjr/mathts-functions` remains 100% browser-safe.
 *
 * @packageDocumentation
 */

import type { ScalarSearchStopReason } from './scalar-search.js';

/** Scalar telemetry snapshot emitted after each logged generation of symbolic regression. */
export interface LoggerScalarEvent {
  /** Monotonic logger step counter (0-based across logged steps). */
  readonly step: number;
  /** Generation index (`0` for the initial population, `1..N` for evolution). */
  readonly generation: number;
  /** Cumulative expression evaluations completed so far. */
  readonly evaluations: number;
  /** Best finite Pareto-front loss (`Infinity` when front is empty). */
  readonly loss: number;
  /** Complexity of the minimum-loss front row (`0` when front is empty). */
  readonly bestComplexity: number;
  /** Number of equations currently on the Pareto front. */
  readonly paretoFrontSize: number;
  /** Current simulated annealing temperature. */
  readonly temperature: number;
  /** Wall-clock timestamp (`Date.now()`) when the event was recorded. */
  readonly timestampMs: number;
  /** Run identifier associated with this fit. */
  readonly runId?: string;
  /** Target column index for multi-target regression. */
  readonly targetIndex?: number;
  /** Optional additional named scalar metrics (for example per-complexity losses). */
  readonly metrics?: Readonly<Record<string, number>>;
}

/** Run metadata passed to {@link AbstractLoggerSpec.onStart}. */
export interface LoggerStartMetadata {
  readonly runId: string;
  readonly variables: readonly string[];
  readonly targetIndex?: number;
}

/** Completion summary passed to {@link AbstractLoggerSpec.onEnd}. */
export interface LoggerEndSummary {
  readonly runId: string;
  readonly evaluations: number;
  readonly stopReason: ScalarSearchStopReason;
  readonly bestLoss: number;
  readonly targetIndex?: number;
}

/**
 * Logger interface mirroring PySR's `AbstractLoggerSpec`.
 *
 * Implement this interface or use {@link StructuredLoggerSpec} /
 * {@link TensorBoardLoggerSpec} with `SymbolicRegressor({ loggerSpec })`.
 */
export interface AbstractLoggerSpec {
  /** Backend kind identifier (for example `'structured'` or `'tensorboard'`). */
  readonly kind: string;
  /** Logical log directory label (metadata only; browser-safe). */
  readonly logDir?: string;
  /** Emit scalar metrics every `logInterval` generations (integer >= 1, default `1`). */
  readonly logInterval?: number;
  /** Optional lifecycle hook invoked when fitting begins. */
  onStart?(meta: LoggerStartMetadata): void;
  /** Record one generation's scalar metrics. */
  logScalar(event: LoggerScalarEvent): void;
  /** Optional lifecycle hook invoked when fitting finishes. */
  onEnd?(summary: LoggerEndSummary): void;
  /** Optional accessor returning recorded events kept in memory. */
  getEvents?(): readonly LoggerScalarEvent[];
}

/** Options for {@link StructuredLoggerSpec}. */
export interface StructuredLoggerOptions {
  /** Logical log directory label (metadata only). */
  readonly logDir?: string;
  /** Record once every `logInterval` generations (integer >= 1). Default `1`. */
  readonly logInterval?: number;
  /** Optional callback invoked synchronously for each logged event. */
  readonly onEvent?: (event: LoggerScalarEvent) => void;
  /** Optional cap on in-memory retained events (integer >= 1). Omitted: retain all. */
  readonly maxEvents?: number;
}

function validateLogInterval(logInterval: number | undefined, name: string): number {
  if (logInterval === undefined) return 1;
  if (typeof logInterval !== 'number') {
    throw new TypeError(`${name}: logInterval must be an integer >= 1, got ${typeof logInterval}`);
  }
  if (!Number.isInteger(logInterval) || logInterval < 1) {
    throw new RangeError(`${name}: logInterval must be an integer >= 1, got ${logInterval}`);
  }
  return logInterval;
}

function validateMaxEvents(maxEvents: number | undefined, name: string): number | undefined {
  if (maxEvents === undefined) return undefined;
  if (typeof maxEvents !== 'number') {
    throw new TypeError(`${name}: maxEvents must be an integer >= 1, got ${typeof maxEvents}`);
  }
  if (!Number.isInteger(maxEvents) || maxEvents < 1) {
    throw new RangeError(`${name}: maxEvents must be an integer >= 1, got ${maxEvents}`);
  }
  return maxEvents;
}

/**
 * Structured in-memory and callback scalar logger implementing {@link AbstractLoggerSpec}.
 *
 * Retains per-generation {@link LoggerScalarEvent} records and serializes them
 * as newline-delimited JSON (`toJsonl()`). 100% browser-safe.
 */
export class StructuredLoggerSpec implements AbstractLoggerSpec {
  readonly kind = 'structured';
  readonly logDir: string | undefined;
  readonly logInterval: number;
  private readonly onEvent: ((event: LoggerScalarEvent) => void) | undefined;
  private readonly maxEvents: number | undefined;
  private readonly events: LoggerScalarEvent[] = [];
  private readonly starts: LoggerStartMetadata[] = [];
  private readonly ends: LoggerEndSummary[] = [];

  constructor(options?: StructuredLoggerOptions) {
    if (options?.logDir !== undefined && typeof options.logDir !== 'string') {
      throw new TypeError('StructuredLoggerSpec: logDir must be a string');
    }
    if (options?.onEvent !== undefined && typeof options.onEvent !== 'function') {
      throw new TypeError('StructuredLoggerSpec: onEvent must be a function');
    }
    this.logDir = options?.logDir;
    this.logInterval = validateLogInterval(options?.logInterval, 'StructuredLoggerSpec');
    this.onEvent = options?.onEvent;
    this.maxEvents = validateMaxEvents(options?.maxEvents, 'StructuredLoggerSpec');
  }

  /** Record run start metadata. */
  onStart(meta: LoggerStartMetadata): void {
    this.starts.push({ ...meta, variables: meta.variables.slice() });
  }

  /** Record a generation scalar event and notify `onEvent` if configured. */
  logScalar(event: LoggerScalarEvent): void {
    if (this.maxEvents !== undefined && this.events.length >= this.maxEvents) {
      this.events.shift();
    }
    this.events.push(event);
    this.onEvent?.(event);
  }

  /** Record run completion summary. */
  onEnd(summary: LoggerEndSummary): void {
    this.ends.push({ ...summary });
  }

  /** Return a shallow copy of all retained scalar events. */
  getEvents(): readonly LoggerScalarEvent[] {
    return this.events.slice();
  }

  /** Return all recorded run-start metadata entries. */
  getStarts(): readonly LoggerStartMetadata[] {
    return this.starts.slice();
  }

  /** Return all recorded run-end summaries. */
  getEnds(): readonly LoggerEndSummary[] {
    return this.ends.slice();
  }

  /** Serialize retained events to newline-delimited JSON (JSONL). */
  toJsonl(): string {
    return this.events.map((ev) => JSON.stringify(ev)).join('\n');
  }

  /** Clear all retained events and lifecycle records. */
  clear(): void {
    this.events.length = 0;
    this.starts.length = 0;
    this.ends.length = 0;
  }
}

/** One scalar point recorded by {@link TensorBoardLoggerSpec}. */
export interface TensorBoardScalarRecord {
  readonly tag: string;
  readonly step: number;
  readonly value: number;
  readonly wallTimeMs: number;
}

/** Options for {@link TensorBoardLoggerSpec}. */
export interface TensorBoardLoggerOptions {
  /** Logical TensorBoard log directory label. Default `'logs/run'`. */
  readonly logDir?: string;
  /** Record once every `logInterval` generations (integer >= 1). Default `1`. */
  readonly logInterval?: number;
  /** Optional prefix prepended to TensorBoard scalar tags (for example `'sr/'`). */
  readonly logPrefix?: string;
  /** Optional callback invoked for each generation {@link LoggerScalarEvent}. */
  readonly onEvent?: (event: LoggerScalarEvent) => void;
  /** Optional callback invoked for every individual `(tag, value, step)` scalar write. */
  readonly onScalar?: (tag: string, value: number, step: number) => void;
}

/**
 * Browser-safe TensorBoard-compatible logger mirroring PySR's
 * `TensorBoardLoggerSpec`.
 *
 * Records scalar series under standard TensorBoard tags (`loss/best`,
 * `complexity/best`, `search/evaluations`, `search/pareto_front_size`,
 * `search/temperature`, plus any extra per-generation metrics) in memory and
 * forwards them to optional callbacks without importing `node:fs`.
 */
export class TensorBoardLoggerSpec implements AbstractLoggerSpec {
  readonly kind = 'tensorboard';
  readonly logDir: string;
  readonly logInterval: number;
  readonly logPrefix: string;
  private readonly onEvent: ((event: LoggerScalarEvent) => void) | undefined;
  private readonly onScalar: ((tag: string, value: number, step: number) => void) | undefined;
  private readonly events: LoggerScalarEvent[] = [];
  private readonly scalars = new Map<string, TensorBoardScalarRecord[]>();
  private readonly starts: LoggerStartMetadata[] = [];
  private readonly ends: LoggerEndSummary[] = [];

  constructor(options?: TensorBoardLoggerOptions) {
    if (options?.logDir !== undefined && typeof options.logDir !== 'string') {
      throw new TypeError('TensorBoardLoggerSpec: logDir must be a string');
    }
    if (options?.logPrefix !== undefined && typeof options.logPrefix !== 'string') {
      throw new TypeError('TensorBoardLoggerSpec: logPrefix must be a string');
    }
    if (options?.onEvent !== undefined && typeof options.onEvent !== 'function') {
      throw new TypeError('TensorBoardLoggerSpec: onEvent must be a function');
    }
    if (options?.onScalar !== undefined && typeof options.onScalar !== 'function') {
      throw new TypeError('TensorBoardLoggerSpec: onScalar must be a function');
    }
    this.logDir = options?.logDir ?? 'logs/run';
    this.logInterval = validateLogInterval(options?.logInterval, 'TensorBoardLoggerSpec');
    this.logPrefix = options?.logPrefix ?? '';
    this.onEvent = options?.onEvent;
    this.onScalar = options?.onScalar;
  }

  private writeTag(rawTag: string, value: number, step: number, wallTimeMs: number): void {
    const tag = `${this.logPrefix}${rawTag}`;
    let series = this.scalars.get(tag);
    if (series === undefined) {
      series = [];
      this.scalars.set(tag, series);
    }
    series.push({ tag, step, value, wallTimeMs });
    this.onScalar?.(tag, value, step);
  }

  /** Record run start metadata. */
  onStart(meta: LoggerStartMetadata): void {
    this.starts.push({ ...meta, variables: meta.variables.slice() });
  }

  /** Emit TensorBoard scalar series for one generation event. */
  logScalar(event: LoggerScalarEvent): void {
    this.events.push(event);
    const targetPrefix = event.targetIndex === undefined ? '' : `target_${event.targetIndex}/`;
    const t = event.timestampMs;
    const step = event.step;
    this.writeTag(`${targetPrefix}loss/best`, event.loss, step, t);
    this.writeTag(`${targetPrefix}complexity/best`, event.bestComplexity, step, t);
    this.writeTag(`${targetPrefix}search/evaluations`, event.evaluations, step, t);
    this.writeTag(`${targetPrefix}search/pareto_front_size`, event.paretoFrontSize, step, t);
    this.writeTag(`${targetPrefix}search/temperature`, event.temperature, step, t);
    if (event.metrics !== undefined) {
      for (const [key, val] of Object.entries(event.metrics)) {
        this.writeTag(`${targetPrefix}${key}`, val, step, t);
      }
    }
    this.onEvent?.(event);
  }

  /** Record run completion summary. */
  onEnd(summary: LoggerEndSummary): void {
    this.ends.push({ ...summary });
  }

  /** Return all retained raw generation events. */
  getEvents(): readonly LoggerScalarEvent[] {
    return this.events.slice();
  }

  /** Return all recorded TensorBoard scalar tag names. */
  getTags(): readonly string[] {
    return [...this.scalars.keys()];
  }

  /** Return scalar points for `tag`, or all scalar points across all tags when omitted. */
  getScalars(tag?: string): readonly TensorBoardScalarRecord[] {
    if (tag !== undefined) {
      return (this.scalars.get(tag) ?? []).slice();
    }
    const all: TensorBoardScalarRecord[] = [];
    for (const series of this.scalars.values()) {
      for (const rec of series) all.push(rec);
    }
    return all;
  }

  /** Return a plain JSON-serializable snapshot of all recorded TensorBoard series. */
  toJSON(): {
    readonly kind: 'tensorboard';
    readonly logDir: string;
    readonly tags: Readonly<Record<string, readonly TensorBoardScalarRecord[]>>;
    readonly starts: readonly LoggerStartMetadata[];
    readonly ends: readonly LoggerEndSummary[];
  } {
    const tags: Record<string, readonly TensorBoardScalarRecord[]> = {};
    for (const [k, v] of this.scalars.entries()) {
      tags[k] = v.slice();
    }
    return {
      kind: 'tensorboard',
      logDir: this.logDir,
      tags,
      starts: this.starts.slice(),
      ends: this.ends.slice(),
    };
  }

  /** Clear all retained events and scalar series. */
  clear(): void {
    this.events.length = 0;
    this.scalars.clear();
    this.starts.length = 0;
    this.ends.length = 0;
  }
}

/** One Pareto-front equation snapshot inside a {@link TracingRecord}. */
export interface TracingFrontEntry {
  readonly complexity: number;
  readonly loss: number;
  readonly score: number | null;
  readonly key: string;
  readonly equation: string;
}

/**
 * Per-generation search & hall-of-fame trace snapshot emitted when
 * `useTracing: true` (`tracing_file` / `use_tracing`).
 */
export interface TracingRecord {
  readonly schemaVersion: 1;
  readonly runId: string;
  readonly generation: number;
  readonly evaluations: number;
  readonly temperature: number;
  readonly paretoFrontSize: number;
  readonly bestLoss: number;
  readonly bestComplexity: number;
  readonly bestKey: string | null;
  readonly front: readonly TracingFrontEntry[];
  readonly timestampMs: number;
  readonly targetIndex?: number;
}
