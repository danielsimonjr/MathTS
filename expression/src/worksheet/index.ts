/**
 * Worksheets in the notation of Mathcad.
 *
 * @packageDocumentation
 */

export {
  Worksheet,
  createWorksheet,
  type RangeTable,
  type RegionResult,
  type WorksheetOptions,
  type WorksheetReport,
} from './worksheet.js';
export { WorksheetError, type TraceStep } from './worksheet-scope.js';
export { DEFAULT_SYSTEM_VARIABLES, type SystemVariables } from './system-variables.js';
export { RangeVariable } from './range-variable.js';
export { vectorize } from './operators.js';
export type { SymbolicStep, WorksheetFunction, WorksheetHost } from './hooks.js';
