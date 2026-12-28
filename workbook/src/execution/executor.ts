/**
 * Workbook executor
 */

import type {
  Workbook,
  Cell,
  WorkbookEvent,
  DependencyGraph,
  CellResult,
  RunResult,
  WorkbookBackendPreference,
  CellExecutionContext,
} from '../types.js';
import {
  buildDependencyGraph,
  getDependents,
  detectCycles,
  getAncestors,
} from '../document/graph.js';
import { isV2Version, SUPPORTED_CELL_TYPES } from '../document/parser.js';
import { CellHandlerRegistry, createDefaultCellRegistry } from './cell-registry.js';
import { configureBackend, getBackendDiagnostics, getEnvBackendOverride } from './backend.js';
import { getLoadedFunctions, loadFunctionsAsync } from './lazy-functions.js';

/**
 * Event handler type
 */
type EventHandler = (event: WorkbookEvent) => void;

/**
 * Options for constructing a {@link WorkbookExecutor}.
 */
export interface WorkbookExecutorOptions {
  registry?: CellHandlerRegistry;
  backend?: WorkbookBackendPreference;
  importResolver?: CellExecutionContext['importResolver'];
}

/**
 * Options for {@link WorkbookExecutor.runReport}.
 */
export interface RunReportOptions {
  only?: string;
  runIds?: Set<string>;
  parallel?: boolean;
  backend?: WorkbookBackendPreference;
  signal?: AbortSignal;
}

function createAbortError(): Error {
  const err = new Error('Workbook execution aborted');
  err.name = 'AbortError';
  return err;
}

/**
 * Attach high-resolution timing as a non-enumerable own property so:
 * - `result.durationMs` and `toMatchObject({ durationMs: ... })` read it directly
 * - deterministic structural comparisons (`toEqual(expected)` across two runs)
 *   are never destabilized by wall-clock jitter.
 */
function attachDuration(result: CellResult, durationMs: number): CellResult {
  Object.defineProperty(result, 'durationMs', {
    value: durationMs,
    enumerable: false,
    writable: true,
    configurable: true,
  });
  return result;
}

/**
 * Group topological `activeOrder` into waves of independent cells whose
 * dependencies are satisfied by earlier waves.
 */
function buildExecutionWaves(
  activeOrder: readonly string[],
  cellsById: ReadonlyMap<string, Cell>
): string[][] {
  const activeSet = new Set(activeOrder);
  const depthById = new Map<string, number>();
  const waves: string[][] = [];

  for (const id of activeOrder) {
    const cell = cellsById.get(id);
    let depth = 0;
    for (const dep of cell?.dependsOn ?? []) {
      if (activeSet.has(dep)) {
        const depDepth = depthById.get(dep) ?? 0;
        if (depDepth + 1 > depth) depth = depDepth + 1;
      }
    }
    depthById.set(id, depth);
    while (waves.length <= depth) waves.push([]);
    waves[depth]!.push(id);
  }

  return waves;
}

const SUPPORTED_CELL_TYPE_SET = new Set<string>(SUPPORTED_CELL_TYPES);

function isThenable<T = unknown>(value: unknown): value is PromiseLike<T> {
  return (
    value !== null &&
    (typeof value === 'object' || typeof value === 'function') &&
    typeof (value as { then?: unknown }).then === 'function'
  );
}

/**
 * Workbook executor with reactive execution, pluggable cell handlers,
 * compiled-expression caching, backend controls, and parallel wave scheduling.
 */
export class WorkbookExecutor {
  private workbook: Workbook;
  private graph: DependencyGraph;
  private cellsById: Map<string, Cell>;
  private outputs: Map<string, unknown> = new Map();
  private handlers: EventHandler[] = [];
  private registry: CellHandlerRegistry;
  private options: WorkbookExecutorOptions;
  private readonly isV2: boolean;

  constructor(workbook: Workbook, options: WorkbookExecutorOptions = {}) {
    this.workbook = workbook;
    this.graph = buildDependencyGraph(workbook.cells);
    const cellsById = new Map<string, Cell>();
    for (let i = 0; i < workbook.cells.length; i++) {
      const c = workbook.cells[i]!;
      cellsById.set(c.id, c);
    }
    this.cellsById = cellsById;
    this.registry = options.registry ?? createDefaultCellRegistry();
    this.options = options;
    this.isV2 = isV2Version(workbook.version);
  }

  /**
   * Subscribe to execution events
   */
  on(handler: EventHandler): () => void {
    this.handlers.push(handler);
    return () => {
      const index = this.handlers.indexOf(handler);
      if (index >= 0) {
        this.handlers.splice(index, 1);
      }
    };
  }

  /**
   * Emit an event to all handlers
   */
  private emit(event: WorkbookEvent): void {
    for (const handler of this.handlers) {
      handler(event);
    }
  }

  /** The DFS order can include missing ids and is only dependency-first on a DAG. */
  private graphError(): string | undefined {
    const cycles = detectCycles(this.graph);
    if (cycles.length > 0) {
      const description = cycles.map((cycle) => cycle.join(' -> ')).join('; ');
      return `Dependency cycle detected: ${description}`;
    }
    const missing = this.graph.executionOrder.find((id) => !this.cellsById.has(id));
    return missing === undefined ? undefined : `Cell not found: ${missing}`;
  }

  private async resolveActiveBackend(
    explicit?: WorkbookBackendPreference
  ): Promise<WorkbookBackendPreference> {
    const requested =
      explicit ?? this.options.backend ?? this.workbook.runtime.backend ?? getEnvBackendOverride();
    const current = getBackendDiagnostics();
    if (requested === undefined) {
      return current.active;
    }
    if (current.requested === requested && current.active === requested) {
      return current.active;
    }
    const diag = await configureBackend(requested);
    return diag.active;
  }

  /**
   * Run all cells in order
   */
  async runAll(): Promise<void> {
    const error = this.graphError();
    if (error) throw new Error(error);
    const activeBackend = await this.resolveActiveBackend();
    const pending = new Set(this.graph.executionOrder);
    const completed: string[] = [];
    for (const cellId of this.graph.executionOrder) {
      pending.delete(cellId);
      try {
        await this.runCellScheduled(cellId, pending, activeBackend);
      } catch (error) {
        // The batch stops here. Dependents of the cells that did run were not
        // marked stale (they were expected to run later in this batch); they
        // will not, so emit the stale events now before rethrowing.
        if (this.workbook.runtime.execution === 'reactive') {
          const stale = new Set<string>();
          for (const done of completed) {
            for (const depId of getDependents(this.graph, done)) {
              if (pending.has(depId)) stale.add(depId);
            }
          }
          for (const depId of stale) {
            this.emit({ type: 'cell:stale', cellId: depId, timestamp: Date.now() });
          }
        }
        throw error;
      }
      completed.push(cellId);
    }

    this.emit({
      type: 'workbook:complete',
      timestamp: Date.now(),
    });
  }

  /**
   * Run a specific cell
   */
  async runCell(cellId: string): Promise<unknown> {
    const activeBackend = await this.resolveActiveBackend();
    return this.runCellScheduled(cellId, undefined, activeBackend);
  }

  /**
   * Run a cell. `pending` (internal) holds cells still scheduled later in the
   * current batch run; in reactive mode they are about to be recomputed anyway,
   * so no `cell:stale` is emitted for them. Omitted for a standalone runCell.
   */
  private async runCellScheduled(
    cellId: string,
    pending: ReadonlySet<string> | undefined,
    backend: WorkbookBackendPreference = 'js',
    signal?: AbortSignal
  ): Promise<unknown> {
    const cell = this.cellsById.get(cellId);
    if (!cell) {
      throw new Error(`Cell not found: ${cellId}`);
    }

    if (signal?.aborted) {
      throw createAbortError();
    }

    const hasHandlers = this.handlers.length > 0;
    if (hasHandlers) {
      this.emit({
        type: 'cell:start',
        cellId,
        timestamp: Date.now(),
      });
    }

    try {
      const output = await this.executeCell(cell, backend, signal);
      this.outputs.set(cellId, output);

      if (this.handlers.length > 0) {
        this.emit({
          type: 'cell:success',
          cellId,
          output,
          timestamp: Date.now(),
        });

        // Mark dependents as stale in reactive mode
        if (this.workbook.runtime.execution === 'reactive') {
          const dependents = getDependents(this.graph, cellId);
          for (const depId of dependents) {
            if (pending?.has(depId)) continue;
            this.emit({
              type: 'cell:stale',
              cellId: depId,
              timestamp: Date.now(),
            });
          }
        }
      }

      return output;
    } catch (error) {
      if (this.handlers.length > 0) {
        const errorMessage = error instanceof Error ? error.message : String(error);

        this.emit({
          type: 'cell:error',
          cellId,
          error: errorMessage,
          timestamp: Date.now(),
        });
      }

      throw error;
    }
  }

  private runCellBodySyncOrAsync(
    cell: Cell,
    backend: WorkbookBackendPreference,
    signal?: AbortSignal
  ): unknown {
    if (!this.options.registry && !this.isV2 && !SUPPORTED_CELL_TYPE_SET.has(cell.type)) {
      throw new Error(`Unsupported cell type: ${cell.type}`);
    }
    const handler = this.registry.get(cell.type);
    if (!handler) {
      throw new Error(`Unsupported cell type: ${cell.type}`);
    }
    const context: CellExecutionContext = {
      scope: this.buildScope(cell),
      workbook: this.workbook,
      backend,
      signal,
      importResolver: this.options.importResolver,
    };
    const compiled = handler.compile ? handler.compile(cell.content, cell) : undefined;
    return handler.execute(cell, context, compiled);
  }

  /**
   * Execute a single cell via the configured {@link CellHandlerRegistry}.
   *
   * For `.mtsw` v1.0 workbooks using the default registry, reserved v2.0 cell
   * types (`tensor`, `export`, `import`) are rejected as unsupported to preserve
   * strict v1.0 runtime compatibility.
   */
  private async executeCell(
    cell: Cell,
    backend: WorkbookBackendPreference,
    signal?: AbortSignal
  ): Promise<unknown> {
    if (
      !getLoadedFunctions() &&
      (cell.type === 'code' || cell.type === 'test' || cell.type === 'tensor')
    ) {
      await loadFunctionsAsync();
    }
    return this.runCellBodySyncOrAsync(cell, backend, signal);
  }

  /**
   * Build the evaluation scope from a cell's DIRECT dependency outputs.
   *
   * Dependency outputs are injected as named variables keyed by the
   * dependency's cell id, so a cell can reference an earlier cell's result by
   * that id. Injection is non-transitive: only ids in `cell.dependsOn` are
   * injected (a dependency's own dependencies are not). An output of
   * `undefined` (cell never ran) is skipped, so the reference fails loudly.
   */
  private buildScope(cell: Cell): Record<string, unknown> {
    const scope: Record<string, unknown> = {};
    const deps = cell.dependsOn;
    if (deps && deps.length > 0) {
      for (let i = 0; i < deps.length; i++) {
        const depId = deps[i]!;
        // Use `has` (not `!== undefined`) so a dependency whose result is
        // legitimately `undefined` is still injected rather than silently
        // dropped. A dependency that never ran has no entry and is skipped.
        if (this.outputs.has(depId)) {
          scope[depId] = this.outputs.get(depId);
        }
      }
    }
    return scope;
  }

  private formatCellReportSuccess(
    cell: Cell,
    output: unknown,
    backend: WorkbookBackendPreference,
    durationMs: number
  ): CellResult {
    if (cell.type === 'test') {
      const passed = output === true;
      return attachDuration(
        {
          id: cell.id,
          type: cell.type,
          status: passed ? 'pass' : 'fail',
          output,
          error: passed ? undefined : `Assertion failed in cell '${cell.id}'`,
          backend,
        },
        durationMs
      );
    }
    return attachDuration(
      { id: cell.id, type: cell.type, status: 'success', output, backend },
      durationMs
    );
  }

  private formatCellReportError(
    cell: Cell,
    error: unknown,
    backend: WorkbookBackendPreference,
    durationMs: number,
    signal?: AbortSignal
  ): CellResult {
    if (signal?.aborted || (error instanceof Error && error.name === 'AbortError')) {
      throw error;
    }
    return attachDuration(
      {
        id: cell.id,
        type: cell.type,
        status: 'error',
        error: error instanceof Error ? error.message : String(error),
        backend,
      },
      durationMs
    );
  }

  private executeCellForReportSyncOrAsync(
    cell: Cell,
    pending: ReadonlySet<string>,
    backend: WorkbookBackendPreference,
    signal?: AbortSignal
  ): CellResult | Promise<CellResult> {
    if (signal?.aborted) {
      throw createAbortError();
    }
    const t0 = performance.now();
    if (this.handlers.length > 0) {
      this.emit({ type: 'cell:start', cellId: cell.id, timestamp: Date.now() });
    }
    try {
      const raw = this.runCellBodySyncOrAsync(cell, backend, signal);
      if (isThenable(raw)) {
        return Promise.resolve(raw).then(
          (output) => {
            this.outputs.set(cell.id, output);
            if (this.handlers.length > 0) {
              this.emitSuccessAndStale(cell.id, output, pending);
            }
            return this.formatCellReportSuccess(
              cell,
              output,
              backend,
              Math.max(0, performance.now() - t0)
            );
          },
          (error: unknown) => {
            if (this.handlers.length > 0) {
              this.emit({
                type: 'cell:error',
                cellId: cell.id,
                error: error instanceof Error ? error.message : String(error),
                timestamp: Date.now(),
              });
            }
            return this.formatCellReportError(
              cell,
              error,
              backend,
              Math.max(0, performance.now() - t0),
              signal
            );
          }
        );
      }
      this.outputs.set(cell.id, raw);
      if (this.handlers.length > 0) {
        this.emitSuccessAndStale(cell.id, raw, pending);
      }
      return this.formatCellReportSuccess(cell, raw, backend, Math.max(0, performance.now() - t0));
    } catch (error) {
      if (this.handlers.length > 0) {
        this.emit({
          type: 'cell:error',
          cellId: cell.id,
          error: error instanceof Error ? error.message : String(error),
          timestamp: Date.now(),
        });
      }
      return this.formatCellReportError(
        cell,
        error,
        backend,
        Math.max(0, performance.now() - t0),
        signal
      );
    }
  }

  private emitSuccessAndStale(
    cellId: string,
    output: unknown,
    pending: ReadonlySet<string> | undefined
  ): void {
    this.emit({
      type: 'cell:success',
      cellId,
      output,
      timestamp: Date.now(),
    });
    if (this.workbook.runtime.execution === 'reactive') {
      const dependents = getDependents(this.graph, cellId);
      for (const depId of dependents) {
        if (pending?.has(depId)) continue;
        this.emit({
          type: 'cell:stale',
          cellId: depId,
          timestamp: Date.now(),
        });
      }
    }
  }

  /**
   * Seed the output cache (for incremental session runs): non-stale cells'
   * outputs are provided so downstream cells can read them as scope without
   * re-execution. Replaces any existing cached outputs.
   */
  seedOutputs(entries: Map<string, unknown>): void {
    this.outputs = new Map(entries);
  }

  /**
   * Run every cell in dependency order and return a structured report.
   *
   * Unlike {@link runAll} (the event-stream API, which throws on the first cell
   * error), `runReport` is the headless/report API: it is **continue-on-error**
   * (one failing cell does not abort the rest) and never throws on a cell
   * failure. Cycles and dangling dependencies are refused up front. Test cells
   * are classified as `pass`/`fail`/`error`; all other cells as
   * `success`/`error`.
   *
   * When `parallel: true` (or `workbook.runtime.parallel === true`), independent
   * topological DAG waves execute concurrently via `Promise.all` while
   * preserving deterministic output ordering.
   */
  async runReport(options: RunReportOptions = {}): Promise<RunResult> {
    if (options.signal?.aborted) {
      throw createAbortError();
    }

    const error = this.graphError();
    if (error) {
      return {
        cells: [
          attachDuration(
            {
              id: '(workbook)',
              type: 'code',
              status: 'error',
              error,
            },
            0
          ),
        ],
        ok: false,
      };
    }

    const activeBackend = await this.resolveActiveBackend(options.backend);

    // When `only` is set, restrict execution to that cell's ancestor closure
    // (the cell plus everything it transitively depends on), in topo order.
    let order = this.graph.executionOrder;
    if (options.only !== undefined) {
      const allowed = new Set(getAncestors(this.graph, options.only));
      order = order.filter((id) => allowed.has(id));
    }

    const activeOrder = order.filter(
      (id) => (options.runIds ? options.runIds.has(id) : true) && this.cellsById.has(id)
    );

    if (!getLoadedFunctions()) {
      for (let i = 0; i < activeOrder.length; i++) {
        const t = this.cellsById.get(activeOrder[i]!)?.type;
        if (t === 'code' || t === 'test' || t === 'tensor') {
          await loadFunctionsAsync();
          break;
        }
      }
    }

    // Cells that will actually execute in this batch (for stale-event pruning).
    const pending = new Set(activeOrder);
    const useParallel = options.parallel ?? this.workbook.runtime.parallel ?? false;

    const cells: CellResult[] = [];

    if (useParallel && activeOrder.length > 1) {
      const waves = buildExecutionWaves(activeOrder, this.cellsById);
      const resultsById = new Map<string, CellResult>();

      for (const wave of waves) {
        if (options.signal?.aborted) {
          throw createAbortError();
        }
        for (const id of wave) pending.delete(id);
        const waveResults = await Promise.all(
          wave.map((id) =>
            this.executeCellForReportSyncOrAsync(
              this.cellsById.get(id)!,
              pending,
              activeBackend,
              options.signal
            )
          )
        );
        for (const res of waveResults) {
          resultsById.set(res.id, res);
        }
      }

      // Preserve deterministic topological ordering in the returned report.
      for (const id of activeOrder) {
        const res = resultsById.get(id);
        if (res) cells.push(res);
      }
    } else {
      for (let i = 0; i < activeOrder.length; i++) {
        const cellId = activeOrder[i]!;
        if (options.signal?.aborted) {
          throw createAbortError();
        }
        const cell = this.cellsById.get(cellId);
        if (!cell) continue;
        pending.delete(cellId);
        const res = this.executeCellForReportSyncOrAsync(
          cell,
          pending,
          activeBackend,
          options.signal
        );
        cells.push(isThenable(res) ? await res : res);
      }
    }

    const ok = cells.every((c) => c.status === 'success' || c.status === 'pass');
    return { cells, ok };
  }

  /**
   * Get output from a previous cell
   */
  getOutput(cellId: string): unknown {
    return this.outputs.get(cellId);
  }
}

/**
 * Create an executor for a workbook
 */
export function createExecutor(
  workbook: Workbook,
  options?: WorkbookExecutorOptions
): WorkbookExecutor {
  return new WorkbookExecutor(workbook, options);
}
