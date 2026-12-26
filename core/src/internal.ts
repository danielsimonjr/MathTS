/**
 * Internal shared utilities, exposed via the `@danielsimonjr/mathts-core/internal`
 * subpath export so downstream packages (functions, expression) build on ONE copy
 * of the type guards, number formatting/parsing, and object helpers instead of each
 * maintaining a drifting fork.
 *
 * This is deliberately NOT part of core's main public API (`.`), which stays focused
 * on the numeric types, typed-function integration, and factory. These are lower-level
 * helpers shared across the monorepo. See the `project-all-libraries-build-on-core`
 * principle: keep the implementation in the standard layer once and let it propagate.
 */
export type {
  WasmMemoryHandle,
  CompiledWasmModule,
  AbortSignalLike,
} from './platform/platform-types.js';
// Factory-only guards stay on the factory-substrate entry point.
export {
  type BigNumber,
  type Complex,
  type Fraction,
  type Unit,
  type Matrix,
  type DenseMatrix,
  type SparseMatrix,
  type Range,
  type IndexDimension,
  type Index,
  isNumber,
  isBigNumber,
  isBigInt,
  isComplex,
  isFraction,
  isUnit,
  isString,
  isArray,
  isMatrix,
  isCollection,
  isDenseMatrix,
  isSparseMatrix,
  isRange,
  isIndex,
  isBoolean,
  isFunction,
  isDate,
  isRegExp,
  isObject,
  isMap,
  isNull,
  isUndefined,
  typeOf,
} from './type-guards/is.js';
export * from './numeric/number.js';
export * from './text-format/radix-literal.js';
export { decimalRoundingFromCode } from './types/bignumber/bignumber.js';
export * from './collections/object.js';
export { hasOwnProperty, endsWith, warnOnce, memoize } from './type-guards/shared.js';
export type { MemoizedFunction } from './type-guards/shared.js';

// mathjs-compatible tolerance/matrix/number config (ConfigOptions/DEFAULT_CONFIG),
// shared by the factory substrate and its hosts. Distinct from — and NOT to be
// confused with — the publicly-exported `MathTSConfig`/`DEFAULT_CONFIG` from
// `./function-registry/registry.ts` (the factory-registry/backend-routing config); the two
// serve different subsystems and are intentionally NOT merged.
export type { ConfigOptions } from './config/config.js';
export { DEFAULT_CONFIG } from './config/config.js';

// Error classes (Bucket B, commit 1), consolidated from the 2-3 way duplicated
// copies formerly in expression/src/error/ (base, DimensionError, IndexError)
// and functions/src/error/ (the same three). Verified
// behaviorally identical across all three prior copies (same constructor signature,
// same message format, same custom fields); expression and functions now re-export
// these as shims, so `instanceof DimensionError`/`instanceof IndexError` holds across
// package boundaries. `createIndexError` is the back-compat factory form that
// originated in functions' copy.
// Since #1799 the whole hierarchy comes from `./error/index.js` (`MathError` replaced
// the former mathjs-named base class; #1800 removed its alias).
export {
  MathError,
  ArgumentsError,
  DimensionError,
  IndexError,
  createIndexError,
  DomainError,
  NumericError,
  ParseError,
  ERROR_CODES,
  formatErrorMessage,
  isErrorCode,
  isMathError,
} from './error/index.js';
export type {
  MathErrorOptions,
  DomainErrorParams,
  NumericErrorParams,
  NumericErrorReason,
  ParseErrorOptions,
  ErrorCode,
  ErrorMessageParams,
  MathErrorLike,
} from './error/index.js';
// The one bigint greatest common divisor of the monorepo (non-negative for any signs).
export { gcdBigInt } from './types/bigint-gcd.js';

// The native decimal helpers (#2416, moved from compat in #2757): the exact bigint
// integer square root and the BigNumber power and trigonometric kernels that
// reproduce the digits of decimal.js 10. compat uses the kernels; functions
// re-exports `integerSqrt` as part of its public number-theory API.
export {
  integerSqrt,
  nativeDecimalPow,
  NATIVE_CIRCULAR_TRIG_MAX_PRECISION,
  NATIVE_HYPERBOLIC_TRIG_MAX_PRECISION,
  NATIVE_INVERSE_TRIG_MAX_PRECISION,
  nativeForwardCircularTrig,
  nativeForwardHyperbolicTrig,
  nativeInverseTrig,
} from './decimal/index.js';
export type {
  NativeForwardCircularTrigName,
  NativeForwardHyperbolicTrigName,
  NativeInverseTrigName,
} from './decimal/index.js';

// Dependency factories and their DAG loader. The callable factory accepts
// both indexed dependency records and named dependency interfaces.
export * from './factory-substrate/runtime/factory.js';

// Generic-value string formatting, consolidated from expression/src/utils/string.ts
// and functions/src/utils/string.ts. Aliased to `formatGeneric` because `./numeric/number.js`
// already exports a `format` (for plain numbers) from this same barrel via `export *`
// above — an unaliased `export *` here would collide (TS2308).
export {
  format as formatGeneric,
  stringify,
  escape,
  compareText,
  type GeneralFormatOptions,
} from './text-format/string.js';

// BigNumber (decimal.js-shaped) formatting, consolidated from
// expression/src/utils/bignumber/formatter.ts and functions/src/utils/bignumber/formatter.ts.
// Aliased for the same reason as the string formatter above: `./numeric/number.js` already exports
// `format`/`toEngineering`/`toExponential`/`toFixed` for plain numbers.
export {
  format as formatBigNumber,
  toEngineering as toEngineeringBigNumber,
  toExponential as toExponentialBigNumber,
  toFixed as toFixedBigNumber,
  type BigNumberValue,
} from './text-format/bignumber-formatter.js';

// Unit factory type contract (relocated here as the Unit merges into core; consumed
// by the mathjs-derived Unit while it still lives in the functions package).
export type {
  ComplexValue,
  ComplexConstructor,
  BigNumberConstructor,
  FractionConstructor,
  FractionValue,
  Numeric,
  PrefixDef,
  PrefixTable,
  BaseUnitDef,
  UnitDef,
  UnitComponent,
  UnitSystemEntry,
  UnitSystem,
  UnitSystemName,
  UnitJSON,
  ConverterFn,
  TypeConverters,
  ParseOptions,
  ConvertOptions,
  UnitFormatOptions,
  CreateUnitOptions,
  CreateUnitDefObject,
  UnitConfig,
  SubtractScalar,
  ScalarBinaryOp,
  ScalarUnaryOp,
  UnitDependencies,
  UnitInstance,
  UnitConstructor,
} from './types/unit/unit-types.js';

// The relocated, feature-complete Unit — the factory, its core-wired dependency
// bundle, and a ready-instantiated class — for the functions package to adopt as it
// retires its own copy (Unit-merge Phase 3). `CoreUnit` is the value export; the
// `Unit` *type* continues to come from `is.js`.
export { createCompatUnitClass, exactUnitValueIn } from './types/unit/Unit.js';
export { createUnitClass } from './types/unit/Unit.js';
import {
  addScalar,
  subtractScalar,
  multiplyScalar,
  divideScalar,
  pow,
  abs,
  fix,
  round,
  equal,
  isNumeric,
  number,
  Complex,
  I,
  isComplex,
} from '@danielsimonjr/mathts-core';
import { defaultUnitDependencies } from './types/unit/dependencies.js';
export { Unit as CoreUnit } from '@danielsimonjr/mathts-core';
/** Reuse the public numeric constructors and operations for custom unit factories. */
export const unitDependencies = defaultUnitDependencies({
  addScalar,
  subtractScalar,
  multiplyScalar,
  divideScalar,
  pow,
  abs,
  fix,
  round,
  equal,
  isNumeric,
  number,
  Complex,
  I,
  isComplex,
});

// Cold array/collection/map utilities (Bucket B slice 2), consolidated from the
// duplicate copies formerly in expression/src/utils/{array,collection,map}.ts and
// functions/src/utils/{array,collection,map}.ts. See each source file's header for
// the divergences found and reconciled (map.ts's `[Symbol.iterator]` type-soundness
// fix; array.ts's expression-only `initial`).
//
// Explicit named exports (no `export *`) because array.ts and collection.ts each
// define their OWN `deepMap`/`deepForEach` (array-level vs. Matrix-or-array-aware
// level — collection.ts's versions dispatch to array.ts's under the hood), and
// array.ts's `clone`/`get` collide in name (but not in meaning) with `object.ts`'s
// generic `clone`/`get` already exported above. Aliased below to keep every name
// in this barrel unambiguous; collection.ts's `deepMap`/`deepForEach` keep the
// plain names since they are the ones most call sites want (Matrix-aware).
export type { NestedArray, IdentifiedValue } from './collections/array.js';
export {
  arraySize,
  isEmpty2DSize,
  matrixSize,
  validate,
  validateIndexSourceSize,
  validateIndex,
  isEmptyIndex,
  resize,
  reshape,
  processSizesWildcard,
  squeeze,
  unsqueeze,
  flatten,
  map,
  forEach,
  filter,
  filterRegExp,
  join,
  identify,
  generalize,
  getArrayDataType,
  last,
  initial,
  concat,
  broadcastSizes,
  checkBroadcastingRules,
  broadcastTo,
  broadcastArrays,
  stretch,
  get as getArrayElement,
  deepMap as deepMapArray,
  deepForEach as deepForEachArray,
  clone as cloneArray,
} from './collections/array.js';

export {
  containsCollections,
  deepMap,
  deepForEach,
  reduce,
  scatter,
  validateDimension,
} from './collections/collection.js';
export { _switch } from './collections/transpose-2d.js';

export {
  ObjectWrappingMap,
  PartitionedMap,
  createEmptyMap,
  createMap,
  toObject,
  assign as assignMap,
  isObjectWrappingMap,
} from './collections/map.js';

// WASM loading metrics and shared integrity manifest types.
export type { LoadingMetrics, WasmManifest } from './platform/wasm-loader-types.js';

// Shared WASM-loader RUNTIME logic (SHA-384 integrity verification + packaged
// artifact path resolution), consolidated from the byte-identical `integrity.ts`
// and `resolve.ts` copies formerly duplicated in functions/src/wasm/ and
// matrix/src/backends/wasm/ (see docs/Architecture/duplicate-symbols.json). Each
// package now re-exports these and injects its own `import.meta.url` for path
// resolution. Both WasmModuleLoader and matrix WASMBackend.loadAsModule
// verify the binary before compilation when a manifest exists.
// Lazy imports keep Node fs and crypto off the browser-facing entry.
export {
  sha384OfBuffer,
  loadWasmManifest,
  verifyWasmIntegrity,
  resolvePackagedWasm,
  defaultWasmLocation,
  WASM_ABORT_TEXT,
  translateWasmAbort,
  guardWasmAborts,
  WasmModuleLoader,
  registerWasmModuleProvider,
  getLoadedWasmModule,
} from './platform/wasm-loader.js';

export { allocAsHeader } from './platform/wasm-as-header.js';
export {
  DETERMINISTIC_WASM,
  wasmPolicyAllows,
  overrideWasmPolicy,
  wasmDispatchPolicy,
  type WasmBand,
} from './platform/wasm-policy.js';
export {
  WASM_ELEMENTWISE_OPS,
  WASM_ELEMENTWISE_THRESHOLD,
  elementwiseUnaryDispatch,
  elementwiseChainDispatch,
  ensureWasmScratch,
  resetElementwiseScratch,
  type WasmElementwiseOp,
} from './platform/wasm-elementwise.js';
export {
  WASM_PAIRWISE_MIN_DIM,
  pairwiseSqDistWasm,
  pairwiseSqDistSelfWasm,
  kmeansAssignWasm,
} from './platform/wasm-distance.js';
export { importModule } from './platform/node-module-import.js';

// Power-of-2 scaling for kernels that square their entries, shared by matrix and functions (#1104, #1122).
export {
  SQUARED,
  FOURTH,
  ABS_CUTOFF_LO,
  UNIT_LO,
  UNIT_FLOOR_LO,
  pow2ScaleExponent,
  ldexp,
  ldexpMatrix,
  entryRange,
  allFinite,
  withPow2Scale,
} from './numeric/pow2-scale.js';
export type { EntryRange } from './numeric/pow2-scale.js';
// Allocation-free complex division and reciprocal: the kernels behind `Complex.divide` and
// `Complex.inverse`, for code that keeps complex numbers as plain `{ re, im }` pairs.
export { complexDivideParts, complexInverseParts } from './types/complex/complex-kernels.js';
export type { ComplexOut } from './types/complex/complex-kernels.js';
export {
  bigintToNumber,
  convertToNumber,
  isNumberTypedArray,
} from '@danielsimonjr/mathts-typed-function/internal';
export { NATIVE_MATRIX_BRAND } from './types/type-marker.js';

// The type tag of serialized values (`{ mathts: 'Complex', ... }`): the one place that
// knows the key names. Writers use `jsonTagged`; readers accept `mathts` and `mathjs`.
export {
  JSON_TYPE_KEY,
  LEGACY_JSON_TYPE_KEY,
  findJsonTypeKey,
  getJsonTypeKey,
  isJsonTypeKey,
  jsonTagged,
  readJsonTypeTag,
  setJsonTypeKey,
} from './types/json-tag.js';
export type { JsonTagged, JsonTypeKey, JsonTypeTag } from './types/json-tag.js';
export { notSquareError } from './error/square-error.js';

export {
  isUnaryCollectionCallback,
  unaryCollectionCallback,
} from '@danielsimonjr/mathts-typed-function/internal';

export { nearlyEqualBigNumber } from './scalar-arithmetic/nearly-equal-bignumber.js';
export {
  ROUND_DECIMALS_NOT_INTEGER,
  roundBigNumberDecimals,
} from './scalar-arithmetic/round-bignumber.js';

export * from './kernels/number/index.js';
export { _onlyKeys } from './config/only-keys.js';
export { assertLoopOrder, MAX_LOOP_ORDER } from './numeric/loop-order.js';
export { secantNumeric, type SecantNumericOptions } from './numeric/secant.js';
export { kernelSource, numberLiteral, type KernelBuilder } from './platform/worker-kernels.js';
