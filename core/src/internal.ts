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
export type { WasmMemoryHandle, CompiledWasmModule, AbortSignalLike } from './platform-types.js';
export * from './is.js';
export * from './number.js';
export * from './radix-literal.js';
export { decimalRoundingFromCode } from './types/bignumber.js';
export * from './object.js';
export { hasOwnProperty, endsWith, warnOnce, memoize } from './shared.js';
export type { MemoizedFunction } from './shared.js';

// mathjs-compatible tolerance/matrix/number config (ConfigOptions/DEFAULT_CONFIG),
// shared by the factory substrate and its hosts. Distinct from — and NOT to be
// confused with — the publicly-exported `MathTSConfig`/`DEFAULT_CONFIG` from
// `./factory/factory.ts` (the factory-registry/backend-routing config); the two
// serve different subsystems and are intentionally NOT merged.
export type { ConfigOptions } from './config.js';
export { DEFAULT_CONFIG } from './config.js';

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

// Dependency factories and their DAG loader. The callable factory accepts
// both indexed dependency records and named dependency interfaces.
export * from './factory.js';

// Generic-value string formatting, consolidated from expression/src/utils/string.ts
// and functions/src/utils/string.ts. Aliased to `formatGeneric` because `./number.js`
// already exports a `format` (for plain numbers) from this same barrel via `export *`
// above — an unaliased `export *` here would collide (TS2308).
export {
  format as formatGeneric,
  stringify,
  escape,
  compareText,
  type GeneralFormatOptions,
} from './string.js';

// BigNumber (decimal.js-shaped) formatting, consolidated from
// expression/src/utils/bignumber/formatter.ts and functions/src/utils/bignumber/formatter.ts.
// Aliased for the same reason as the string formatter above: `./number.js` already exports
// `format`/`toEngineering`/`toExponential`/`toFixed` for plain numbers.
export {
  format as formatBigNumber,
  toEngineering as toEngineeringBigNumber,
  toExponential as toExponentialBigNumber,
  toFixed as toFixedBigNumber,
  type BigNumberValue,
} from './bignumber-formatter.js';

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
export { createUnitClass, unitDependencies, Unit as CoreUnit } from './types/unit/index.js';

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
export type { NestedArray, IdentifiedValue } from './array.js';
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
} from './array.js';

export {
  containsCollections,
  deepMap,
  deepForEach,
  reduce,
  scatter,
  validateDimension,
} from './collection.js';
export { _switch } from './switch.js';

export {
  ObjectWrappingMap,
  PartitionedMap,
  createEmptyMap,
  createMap,
  toObject,
  assign as assignMap,
  isObjectWrappingMap,
} from './map.js';

// Shared WASM-loader type shapes, consolidated from the byte-identical copies
// formerly in functions/src/wasm/WasmLoader.ts + integrity.ts and
// matrix/src/backends/WasmLoader.ts + wasm/integrity.ts (see
// docs/Architecture/duplicate-symbols.json). `CompiledWasmModule` itself stays local to
// each package — it genuinely differs (package-scoped ABI subsets).
export type { LoadingMetrics, WasmManifest } from './types/wasm-loader.js';

// Shared WASM-loader RUNTIME logic (SHA-384 integrity verification + packaged
// artifact path resolution), consolidated from the byte-identical `integrity.ts`
// and `resolve.ts` copies formerly duplicated in functions/src/wasm/ and
// matrix/src/backends/wasm/ (see docs/Architecture/duplicate-symbols.json). Each
// package now re-exports these and injects its own `import.meta.url` for path
// resolution. The SHA-384 hash-and-compare-before-instantiate runs inside
// `WasmModuleLoader` (`precompile`, `loadNodeWasm`, `loadBrowserWasm`) before
// compile/instantiate (CLAUDE.md / AGENTS.md Security Invariant #1); guarded by
// both packages' tests/security/wasm-integrity.test.ts and wasm-loader-pin tests.
// Each package's `WasmLoader` CLASS + singleton stay LOCAL — genuinely different
// allocation models (functions: simple id=2 single-pointer; matrix: AS managed
// header+data). Node fs/crypto access is via lazy dynamic import(), so this
// stays off core's browser-facing `.` entry and adds no static node: taint.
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
} from './wasm-loader.js';

export { allocAsHeader } from './wasm-as-header.js';
export { importModule } from './node-module-import.js';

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
} from './pow2-scale.js';
export type { EntryRange } from './pow2-scale.js';
// Allocation-free complex division and reciprocal: the kernels behind `Complex.divide` and
// `Complex.inverse`, for code that keeps complex numbers as plain `{ re, im }` pairs.
export { complexDivideParts, complexInverseParts } from './types/complex-kernels.js';
export type { ComplexOut } from './types/complex-kernels.js';
export { bigintToNumber, convertToNumber, isNumberTypedArray } from './typed/number-input.js';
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
} from './json-tag.js';
export type { JsonTagged, JsonTypeKey, JsonTypeTag } from './json-tag.js';
export { notSquareError } from './square-error.js';

export { isUnaryCollectionCallback, unaryCollectionCallback } from './typed/collection-callback.js';

export { nearlyEqualBigNumber } from './arithmetic/nearly-equal-bignumber.js';
export {
  ROUND_DECIMALS_NOT_INTEGER,
  roundBigNumberDecimals,
} from './arithmetic/round-bignumber.js';

export * from './kernels/number/index.js';

// Factory substrate shared by the domain packages and the functions host.
export {
  configView,
  pushConfigOverlay,
  popConfigOverlay,
  liveAbsTol,
  liveRelTol,
} from './factory-substrate/scope.js';
export { getSafeProperty, setSafeProperty, isSafeProperty } from './customs.js';
export { runWithBigNumberConfig } from './factory-substrate/bignumber/config.js';
export * as factoryChecks from './factory-substrate/factory-guards.js';
export { promoteLogarithm } from './factory-substrate/bigint.js';
export { bigHypot, pNormSumInRange } from './factory-substrate/bignumber-hypot.js';
export { type BigNumberInstance } from './factory-substrate/bignumber/big-number.js';
export {
  bitAndBigNumber,
  bitNotBigNumber,
  bitOrBigNumber,
  bitXor,
  leftShiftBigNumber,
  rightArithShiftBigNumber,
} from './factory-substrate/bignumber/bitwise.js';
export {
  installDecimalClone,
  installDecimalConstructorSettings,
} from './factory-substrate/bignumber/constructor-settings.js';
export { sumDecimal } from './factory-substrate/bignumber/decimal-sum.js';
export { installDecimalTranscendentals } from './factory-substrate/bignumber/decimal-transcendentals.js';
export { Decimal } from './factory-substrate/bignumber/decimal.js';
export { flooredModSnappedBigNumber } from './factory-substrate/bignumber/floored-mod.js';
export { roundedIntegerQuotient } from './factory-substrate/bignumber/integer-quotient.js';
export { randomBigNumber } from './factory-substrate/bignumber/secure-random.js';
export {
  withWorkPrecision,
  atWorkPrecision,
  type PrecisionClass,
} from './factory-substrate/bignumber/work-precision.js';
export {
  createChainClass,
  type ChainInstance,
  type ChainConstructor,
} from './factory-substrate/chain-class.js';
export { createChain } from './factory-substrate/chain.js';
export { createClone } from './factory-substrate/clone.js';
export { type Complex as FactoryComplex } from './factory-substrate/complex-types.js';
export { complexEquals } from './factory-substrate/complex.js';
export { translateDeprecatedEpsilon, configFactory } from './factory-substrate/config-function.js';
export { createCreateUnit } from './factory-substrate/create-unit.js';
export {
  bindFactoryCreator,
  type FactoriesInput,
  type MathTSInstance,
} from './factory-substrate/create.js';
export { deviationSums, scaledDeviationSums } from './factory-substrate/deviation-sums.js';
export { prefixedDomainError } from './factory-substrate/domain-error.js';
export { getOperator } from './factory-substrate/expression-operators.js';
export {
  isBigNumber as factoryIsBigNumber,
  isConstantNode,
  typeOf as factoryTypeOf,
  isFunctionNode,
  isNode,
  isOperatorNode,
  isParenthesisNode,
  isSymbolNode,
  isArrayNode,
  isIndexNode,
  isObjectNode,
  isAccessorNode,
  isDenseMatrix as factoryIsDenseMatrix,
  isSparseMatrix as factoryIsSparseMatrix,
  isUnit as factoryIsUnit,
  isIndex as factoryIsIndex,
  isCollection as factoryIsCollection,
  isRange as factoryIsRange,
  isResultSet,
  isHelp,
  isPartitionedMap,
  isAssignmentNode,
  isBlockNode,
  isConditionalNode,
  isFunctionAssignmentNode,
  isRangeNode,
  isRelationalNode,
  isChain,
} from './factory-substrate/factory-guards.js';
export { createFibonacciHeapClass } from './factory-substrate/fibonacci-heap.js';
export {
  callbackArity,
  parameterName,
  readParameterList,
} from './factory-substrate/function-source.js';
export { createHasNumericValue } from './factory-substrate/has-numeric-value.js';
export { hypotList } from './factory-substrate/hypot-list.js';
export { createImmutableDenseMatrixClass } from './factory-substrate/immutable-dense-matrix.js';
export {
  importFactory,
  type ImportObject,
  type ImportOptions,
} from './factory-substrate/import.js';
export { createIndex } from './factory-substrate/index-function.js';
export { createIsBounded } from './factory-substrate/is-bounded.js';
export { isZeroEntry, isExactZero } from './factory-substrate/is-exact-zero.js';
export { createIsFinite } from './factory-substrate/is-finite.js';
export { createIsInteger } from './factory-substrate/is-integer.js';
export { createIsNaN } from './factory-substrate/is-nan.js';
export { createIsNegative } from './factory-substrate/is-negative.js';
export { createIsNumeric } from './factory-substrate/is-numeric.js';
export { createIsPositive } from './factory-substrate/is-positive.js';
export { createIsZero } from './factory-substrate/is-zero.js';
export { replacer, replaceJsonPrimitive } from './factory-substrate/json-replacer.js';
export { createMatAlgo01xDSid } from './factory-substrate/mat-algo01x-dsid.js';
export { createMatAlgo02xDS0 } from './factory-substrate/mat-algo02x-ds0.js';
export { createMatAlgo03xDSf } from './factory-substrate/mat-algo03x-dsf.js';
export { createMatAlgo04xSidSid } from './factory-substrate/mat-algo04x-sid-sid.js';
export { createMatAlgo05xSfSf } from './factory-substrate/mat-algo05x-sf-sf.js';
export { createMatAlgo06xS0S0 } from './factory-substrate/mat-algo06x-s0s0.js';
export { createMatAlgo07xSSf } from './factory-substrate/mat-algo07x-ssf.js';
export { createMatAlgo08xS0Sid } from './factory-substrate/mat-algo08x-s0sid.js';
export { createMatAlgo09xS0Sf } from './factory-substrate/mat-algo09x-s0sf.js';
export { createMatAlgo10xSids } from './factory-substrate/mat-algo10x-sids.js';
export { createMatAlgo11xS0s } from './factory-substrate/mat-algo11x-s0s.js';
export { createMatAlgo12xSfs } from './factory-substrate/mat-algo12x-sfs.js';
export { createMatAlgo13xDD } from './factory-substrate/mat-algo13x-dd.js';
export { createMatAlgo14xDs } from './factory-substrate/mat-algo14x-ds.js';
export { createMatAlgo15xAs } from './factory-substrate/mat-algo15x-as.js';
export { createMatrixAlgorithmSuite } from './factory-substrate/matrix-algorithm-suite.js';
export { createIndexClass } from './factory-substrate/matrix-index.js';
export {
  type AlgorithmFunction,
  type ElementwiseOperation,
  type IndexInterface,
} from './factory-substrate/matrix-types.js';
export {
  medianInPlace,
  medianNumbers,
  minFrom,
  quickSelectInPlace,
} from './factory-substrate/median-numbers.js';
export { noBignumber, noFraction, noMatrix } from './factory-substrate/noop.js';
export { createNumeric } from './factory-substrate/numeric.js';
export { optimizeCallback } from './factory-substrate/optimize-callback.js';
export {
  createParseNumberWithConfig,
  selectedReductionNumberParser,
} from './factory-substrate/parse-number.js';
export {
  createFineStructure,
  bindLivePhysicalConstants,
  createSpeedOfLight,
  createGravitationConstant,
  createPlanckConstant,
  createReducedPlanckConstant,
  createMagneticConstant,
  createElectricConstant,
  createVacuumImpedance,
  createCoulomb,
  createCoulombConstant,
  createElementaryCharge,
  createBohrMagneton,
  createConductanceQuantum,
  createInverseConductanceQuantum,
  createMagneticFluxQuantum,
  createNuclearMagneton,
  createKlitzing,
  createJosephson,
  createFaraday,
  createBoltzmann,
  createGasConstant,
  createMolarVolume,
  createMolarMass,
  createMolarMassC12,
  createMolarPlanckConstant,
  createAvogadro,
  createLoschmidt,
  createSackurTetrode,
  createStefanBoltzmann,
  createFirstRadiation,
  createSpectralRadiance,
  createSecondRadiation,
  createWienDisplacement,
  createElectronMass,
  createProtonMass,
  createNeutronMass,
  createDeuteronMass,
  createAtomicMass,
  createBohrRadius,
  createClassicalElectronRadius,
  createGravity,
  createPlanckLength,
  createPlanckMass,
  createPlanckTime,
  createPlanckCharge,
  createPlanckTemperature,
  createHartreeEnergy,
  createQuantumOfCirculation,
  createRydberg,
  createThomsonCrossSection,
  createWeakMixingAngle,
  createEfimovFactor,
  createFermiCoupling,
  compatCreateAtomicMass,
  compatCreateAvogadro,
  compatCreateBohrMagneton,
  compatCreateBohrRadius,
  compatCreateBoltzmann,
  compatCreateClassicalElectronRadius,
  compatCreateConductanceQuantum,
  compatCreateCoulomb,
  compatCreateCoulombConstant,
  compatCreateDeuteronMass,
  compatCreateEfimovFactor,
  compatCreateElectricConstant,
  compatCreateElectronMass,
  compatCreateElementaryCharge,
  compatCreateFaraday,
  compatCreateFermiCoupling,
  compatCreateFineStructure,
  compatCreateFirstRadiation,
  compatCreateGasConstant,
  compatCreateGravitationConstant,
  compatCreateGravity,
  compatCreateHartreeEnergy,
  compatCreateInverseConductanceQuantum,
  compatCreateKlitzing,
  compatCreateLoschmidt,
  compatCreateMagneticConstant,
  compatCreateMagneticFluxQuantum,
  compatCreateMolarMass,
  compatCreateMolarMassC12,
  compatCreateMolarPlanckConstant,
  compatCreateMolarVolume,
  compatCreateNeutronMass,
  compatCreateNuclearMagneton,
  compatCreatePlanckCharge,
  compatCreatePlanckConstant,
  compatCreatePlanckLength,
  compatCreatePlanckMass,
  compatCreatePlanckTemperature,
  compatCreatePlanckTime,
  compatCreateProtonMass,
  compatCreateQuantumOfCirculation,
  compatCreateReducedPlanckConstant,
  compatCreateRydberg,
  compatCreateSackurTetrode,
  compatCreateSecondRadiation,
  compatCreateSpeedOfLight,
  compatCreateStefanBoltzmann,
  compatCreateThomsonCrossSection,
  compatCreateVacuumImpedance,
  compatCreateWeakMixingAngle,
  compatCreateWienDisplacement,
  codataUncertainty,
} from './factory-substrate/physical-constants.js';
export {
  realScale,
  squaresLeaveRange,
  rootOfSquaresLostDigits,
  rescaled,
} from './factory-substrate/real-scale.js';
export { createResultSet } from './factory-substrate/result-set.js';
export { toSamples } from './factory-substrate/samples.js';
export { createSpaClass } from './factory-substrate/spa.js';
export { createSplitUnit } from './factory-substrate/split-unit.js';
export { createTypeOf } from './factory-substrate/type-of.js';
export {
  createNumberFieldOps,
  type NumberFieldOps,
  findTypedImpl,
} from './factory-substrate/typed-impl.js';
export {
  type TypedFunction,
  createTyped,
  fractionToNumberConversion,
} from './factory-substrate/typed.js';
export { createUnitFunction } from './factory-substrate/unit-function.js';
