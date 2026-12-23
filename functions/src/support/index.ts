/**
 * Support barrel (#2682): the non-mathematical public exports of
 * `@danielsimonjr/mathts-functions` — runtime config, `help`, `importFactory`,
 * type predicates, the opt-in WASM loader, the canonical error class, the
 * native `chain`, CODATA uncertainties, front export and the mathjs `Index`
 * class, plus the expression entry points (`evaluate`, `parse`, `compile`,
 * `parser`, ...). `src/index.ts` re-exports it with `export *`.
 *
 * @packageDocumentation
 */

export { config, runWithConfig } from './config-api.js'; // GC12: runtime config accessor
// Every public function is a chain method (audit work package 7); overrides the factory `chain`.
export { chain } from './native-chain.js';
export type { PublicConfigOptions } from './config-api.js';
export { MatrixIndex } from './matrix-index-api.js'; // #1818: the mathjs matrix `Index` class
export type { MatrixIndexInstance } from './matrix-index-api.js';
export {
  importFactory,
  type ImportObject,
  type ImportOptions,
} from '@danielsimonjr/mathts-core/factory-substrate';
// Canonical `ArgumentsError` (#1567): the one class identity for the argument-count
// errors the typed layer throws (`DimensionError`/`IndexError` are canonical on
// `@danielsimonjr/mathts-core`, which this package imports).
export { ArgumentsError } from '@danielsimonjr/mathts-core/internal';

// Opt-in AssemblyScript tier. Nothing loads the WASM binary on its own; until
// `await loadWasm()` resolves true, every function runs its JavaScript path.
export { loadWasm, isWasmLoaded } from '../wasm/WasmLoader.js';

export { isNumber, isComplex } from '../shared/is.js';
export {
  isBigInt,
  isFraction,
  isString,
  isArray,
  isBoolean,
  isFunction,
  isDate,
  isRegExp,
  isObject,
  isMap,
  isNull,
  isUndefined,
} from '@danielsimonjr/mathts-core/internal';
export {
  factoryIsBigNumber as isBigNumber,
  factoryIsUnit as isUnit,
  factoryIsRange as isRange,
  factoryIsIndex as isIndex,
  isResultSet,
  isHelp,
  isPartitionedMap,
  isAccessorNode,
  isArrayNode,
  isAssignmentNode,
  isBlockNode,
  isConditionalNode,
  isConstantNode,
  isFunctionAssignmentNode,
  isFunctionNode,
  isIndexNode,
  isNode,
  isObjectNode,
  isOperatorNode,
  isParenthesisNode,
  isRangeNode,
  isRelationalNode,
  isSymbolNode,
  isChain,
} from '@danielsimonjr/mathts-core/factory-substrate';
// True for a matrix of either family (a `matrix()` result or a matrix-package matrix, #1878).
export {
  isMatrix,
  isCollection,
  isDenseMatrix,
  isSparseMatrix,
} from '../matrix-functions/shape/matrix-predicates.js';
export { isObjectWrappingMap } from '@danielsimonjr/mathts-core/internal';

export { frontToJson, frontToLatexTable } from './front-export.js';
export type {
  FrontJson,
  FrontJsonNumber,
  FrontJsonOptions,
  FrontJsonRow,
  FrontLatexTableOptions,
} from './front-export.js';
// Mixed notations, tables of data as text and tables with units (Mathcad)
export {
  formatClockTime,
  formatDMS,
  formatFeetInches,
  parseClockTime,
  parseFeetInches,
  systemTime,
  type FeetInchesOptions,
  type MixedNotationOptions,
} from './measure-text.js';
export {
  readCsv,
  readPrn,
  writeCsv,
  writePrn,
  type CsvCell,
  type ReadCsvOptions,
  type WriteCsvOptions,
  type WritePrnOptions,
} from './delimited-text.js';
export {
  formatUnitTable,
  unitTable,
  type UnitTable,
  type UnitTableColumnSpec,
} from './unit-table.js';
export type { DisplayFormatOptions } from '../string/display-format.js';
// CODATA 2022 absolute uncertainty of a physical constant by name. The dimensionless
// constants (`fineStructure`, ...) are plain numbers, so their uncertainty lives here (#1860).
export { codataUncertainty } from '@danielsimonjr/mathts-core/factory-substrate';

// GC4 — mathjs canonical `help(search)` export (Help class + embedded docs).
export { help, Help } from './help.js';

// Expression evaluator (wired to full math scope)
export {
  evaluate,
  compileExpr,
  compileExpr as compile,
  createInstanceEvaluator,
  EVALUATE_SCOPE_OMIT,
  parse,
  parser,
  Parser,
  physicsScope,
  reviver,
  replacer,
} from './evaluate.js';
export type { PhysicsEvaluateOptions, ParserScopeInstance } from './evaluate.js';
// Public simplify options type (the mathjs `simplify` factory's option bag).
export type { SimplifyOptions } from '../algebra/symbolic/simplify.js';
