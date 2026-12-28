/**
 * Workbook type definitions
 */

/**
 * Supported cell types
 */
export type CellType =
  | 'markdown'
  | 'code'
  | 'tensor'
  | 'equation'
  | 'visualization'
  | 'data'
  | 'test'
  | 'export'
  | 'import';

/**
 * Execution modes
 */
export type ExecutionMode = 'reactive' | 'sequential' | 'manual';

/**
 * Preferred computation backend for workbook execution.
 */
export type WorkbookBackendPreference = 'js' | 'wasm' | 'webgpu';

/**
 * Runtime diagnostics for the active computation backend.
 */
export interface BackendDiagnostics {
  requested: WorkbookBackendPreference;
  active: WorkbookBackendPreference;
  envOverride?: WorkbookBackendPreference;
  wasmAvailable: boolean;
  webgpuAvailable: boolean;
  precision: 'f64' | 'f32';
  fallbackReason?: string;
  precisionNotice?: string;
}

/**
 * Optional bibliography entry stored in workbook metadata (v2.0).
 */
export interface BibliographyEntry {
  id: string;
  type: string;
  title?: string;
  author?: string;
  year?: number | string;
  bibtex?: string;
  csl?: Record<string, unknown>;
  doi?: string;
  url?: string;
}

/**
 * Per-cell presentation and display preferences (v2.0).
 */
export interface CellDisplayMetadata {
  collapsed?: boolean;
  hideCode?: boolean;
  hideOutput?: boolean;
  precision?: number;
  format?: string;
  width?: string | number;
  height?: string | number;
  label?: string;
  [key: string]: unknown;
}

/**
 * Workbook metadata
 */
export interface WorkbookMetadata {
  title?: string;
  author?: string;
  description?: string;
  tags?: string[];
  created?: string;
  modified?: string;
  bibliography?: BibliographyEntry[];
}

/**
 * Runtime configuration
 */
export interface RuntimeConfig {
  engine: 'mathts' | 'custom';
  execution: ExecutionMode;
  timeout?: number;
  backend?: WorkbookBackendPreference;
  parallel?: boolean;
  coordinates?: string[];
}

/**
 * Individual cell in a workbook
 */
export interface Cell {
  id: string;
  type: CellType;
  content: string;
  dependsOn?: string[];
  output?: unknown;
  error?: string;
  display?: CellDisplayMetadata;
  metadata?: Record<string, unknown>;
}

/**
 * Complete workbook structure
 */
export interface Workbook {
  version: string;
  metadata: WorkbookMetadata;
  runtime: RuntimeConfig;
  cells: Cell[];
}

/**
 * Parse result with validation
 */
export interface ParseResult {
  success: boolean;
  workbook?: Workbook;
  errors?: string[];
  warnings?: string[];
}

/**
 * Workbook execution events
 */
export interface WorkbookEvent {
  type: 'cell:start' | 'cell:success' | 'cell:error' | 'cell:stale' | 'workbook:complete';
  cellId?: string;
  output?: unknown;
  error?: string;
  timestamp: number;
}

/**
 * Result of executing a single cell in a run report.
 */
export interface CellResult {
  id: string;
  type: CellType;
  status: 'success' | 'error' | 'pass' | 'fail';
  output?: unknown;
  error?: string;
  durationMs?: number;
  backend?: WorkbookBackendPreference;
}

/**
 * Aggregated result of running an entire workbook (continue-on-error).
 */
export interface RunResult {
  cells: CellResult[];
  ok: boolean;
}

/**
 * Context passed to cell handlers during execution.
 */
export interface CellExecutionContext {
  scope: Record<string, unknown>;
  workbook: Workbook;
  backend: WorkbookBackendPreference;
  signal?: AbortSignal;
  importResolver?: (spec: {
    from: string;
    symbols?: string[];
    cell: Cell;
  }) => Promise<unknown> | unknown;
}

/**
 * Pluggable cell execution handler interface.
 */
export interface ICellHandler<TCompiled = unknown, TOutput = unknown> {
  readonly type: CellType;
  parse?(content: string, cell: Cell): unknown;
  compile?(content: string, cell: Cell): TCompiled;
  execute(
    cell: Cell,
    context: CellExecutionContext,
    compiled?: TCompiled
  ): Promise<TOutput> | TOutput;
  serialize?(cell: Cell): Record<string, unknown>;
}

/**
 * Dependency graph node
 */
export interface DependencyNode {
  id: string;
  dependencies: string[];
  dependents: string[];
}

/**
 * Dependency graph
 */
export interface DependencyGraph {
  nodes: Map<string, DependencyNode>;
  executionOrder: string[];
}
