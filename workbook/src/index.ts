/**
 * @danielsimonjr/mathts-workbook - Scientific workbook runtime
 * @packageDocumentation
 */

// Types
export type {
  Workbook,
  Cell,
  CellType,
  ExecutionMode,
  WorkbookBackendPreference,
  BackendDiagnostics,
  BibliographyEntry,
  CellDisplayMetadata,
  WorkbookMetadata,
  RuntimeConfig,
  ParseResult,
  WorkbookEvent,
  CellResult,
  RunResult,
  CellExecutionContext,
  ICellHandler,
  DependencyNode,
  DependencyGraph,
} from './types.js';

// Parser, validation & CST-preserving updater
export {
  parseWorkbook,
  parseWorkbookDocument,
  validateWorkbookObject,
  serializeWorkbook,
  stripOutputs,
  detectCellType,
  isV2Version,
  SUPPORTED_CELL_TYPES,
  V2_SUPPORTED_CELL_TYPES,
} from './document/parser.js';
export { validateChartSpecs } from './document/charts.js';
export { updateWorkbookCst } from './document/cst-update.js';

// Offline MDZ workbook distribution
export { packWorkbook, extractWorkbook } from './document/mdz.js';
export { readDocument, saveDocument, createDocument } from './execution/document-file.js';
export type { DocumentFile } from './execution/document-file.js';

// Dependency graph
export {
  buildDependencyGraph,
  topologicalSort,
  getDependents,
  detectCycles,
  getAncestors,
  toMermaid,
  toDOT,
} from './document/graph.js';

// Executor, pluggable cell registry & backend controls
export { WorkbookExecutor, createExecutor } from './execution/executor.js';
export type { WorkbookExecutorOptions, RunReportOptions } from './execution/executor.js';
export {
  CellHandlerRegistry,
  createDefaultCellRegistry,
  CompiledExpressionCache,
  compileExpressionCached,
  clearExpressionCache,
  getExpressionCacheSize,
  codeCellHandler,
  testCellHandler,
  dataCellHandler,
  markdownCellHandler,
  equationCellHandler,
  visualizationCellHandler,
  tensorCellHandler,
  importCellHandler,
  exportCellHandler,
} from './execution/cell-registry.js';
export type {
  CompiledExpression,
  ImportDescriptor,
  ExportDescriptor,
} from './execution/cell-registry.js';
export {
  configureBackend,
  getBackendDiagnostics,
  getEnvBackendOverride,
  parseWorkbookBackendPreference,
  resetBackendState,
} from './execution/backend.js';

// Result formatting
export { formatResult } from './render/formatter.js';

// Document export (HTML, TeX, Jupyter, render doc builder)
export { toTeX } from './render/tex.js';
export type { ToTexOptions } from './render/tex.js';
export { toHTML } from './render/html.js';
export type { RenderDoc, RenderCell } from './render/html.js';
export { toIpynb } from './render/ipynb.js';
export { buildRenderDoc } from './cli/render.js';

// Cell mutation (pure, immutable)
export {
  addCell,
  editCell,
  removeCell,
  moveCell,
  renameCell,
  setMetadata,
} from './document/edit.js';
export type { CellPosition, RemoveResult } from './document/edit.js';

// Machine contract
export { SCHEMA_VERSION, VERSION } from './document/contract.js';
export { capabilitiesInfo } from './document/introspect.js';

// Serve session + JSON-RPC router
export { Session } from './execution/session.js';
export { handleRequest } from './execution/rpc.js';

// SVG math typesetting (MathML → SVG)
export { mathMLToSVG } from './render/svg-math.js';
export type { MathSvgOptions } from './render/svg-math.js';

// Kill-able worker-thread execution with a hard timeout
export { runWorkbookWithTimeout, WorkbookTimeoutError } from './timeout-runner.js';
export type {
  RunWorkbookWithTimeoutOptions,
  SerializedCellResult,
  SerializedRunResult,
} from './timeout-runner.js';
