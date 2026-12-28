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
  WorkbookMetadata,
  RuntimeConfig,
  ParseResult,
  WorkbookEvent,
  CellResult,
  RunResult,
  DependencyNode,
  DependencyGraph,
} from './types.js';

// Parser
export {
  parseWorkbook,
  serializeWorkbook,
  stripOutputs,
  detectCellType,
} from './document/parser.js';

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

// Executor
export { WorkbookExecutor, createExecutor } from './execution/executor.js';

// Result formatting
export { formatResult } from './render/formatter.js';

// Document export (TeX; HTML helpers stay CLI-internal)
export { toTeX } from './render/tex.js';
export type { ToTexOptions } from './render/tex.js';
export type { RenderDoc, RenderCell } from './render/html.js';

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
