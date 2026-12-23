/**
 * @danielsimonjr/mathts-core - Core types and utilities for MathTS
 * @packageDocumentation
 */

// =============================================================================
// Core Type System
// =============================================================================

// Interfaces
export type {
  MathTSValue,
  Scalar,
  BackendType,
  NumericType,
  MatrixBackend,
  IMatrix,
  IComplex,
  IFraction,
  IBigNumber,
  MatrixDimensions,
} from './types/interfaces.js';

// Complex numbers
export {
  Complex,
  isComplex,
  I,
  COMPLEX_ZERO,
  COMPLEX_ONE,
  COMPLEX_NEG_ONE,
} from './types/complex/complex.js';

// Range (lazy start:step:end numeric sequence — mathjs parity)
export { createRangeClass, Range } from './types/matrix/Range.js';
export type {
  RangeForEachCallback,
  RangeMapCallback,
  RangeFormatOptions,
  RangeJSON,
} from './types/matrix/Range.js';

// Dual numbers (forward-mode automatic differentiation)
export { Dual, isDual } from './types/dual/dual.js';
// Shared elementary-function derivative table (used by Dual + autograd's DualTensor)
export { DUAL_UNARY_RULES } from './types/dual/dual-rules.js';
export type { DualUnaryRule, DualUnaryRuleName } from './types/dual/dual-rules.js';

// Named mathematical constants (plain numbers): PI, E, TAU, PHI, SQRT2, …
export { PI, E, TAU, PHI, SQRT2, SQRT1_2, LN2, LN10, LOG2E, LOG10E } from './numeric/constants.js';

// mathjs-named lowercase aliases of the constants above (#1571): mathjs exports
// `pi`, `e`, `tau`, `phi`, `i`; MathTS spells them `PI`, `E`, `TAU`, `PHI`, `I`.
// Same values, no second constant — the aliases are the uppercase bindings.
export { PI as pi, E as e, TAU as tau, PHI as phi } from './numeric/constants.js';
export { I as i } from './types/complex/complex.js';

// Canonical error classes (#1567). One `DimensionError`/`IndexError` identity for
// the whole monorepo: `functions` and `expression` import these, so a mismatch
// thrown anywhere is `instanceof DimensionError` against this export.
// #1799: the unified hierarchy. `ArgumentsError` moved here from `functions`, and
// `MathError`, `DomainError`, `NumericError`, `ParseError` and the message catalog
// are new. The unit errors of the same hierarchy are exported with `Unit` below.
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

// Fractions (exact rationals)
export {
  Fraction,
  rationalPow,
  isFraction,
  FRACTION_ZERO,
  FRACTION_ONE,
  FRACTION_NEG_ONE,
  FRACTION_HALF,
  FRACTION_THIRD,
  FRACTION_QUARTER,
} from './types/fraction/fraction.js';
export type { FractionOperand } from './types/fraction/fraction.js';

// BigNumber (arbitrary precision decimals)
export {
  BigNumber,
  bignumber,
  isBigNumber,
  BIGNUMBER_ZERO,
  BIGNUMBER_ONE,
  BIGNUMBER_NEG_ONE,
  BIGNUMBER_TEN,
  BIGNUMBER_PI,
  BIGNUMBER_E,
  BIGNUMBER_LN2,
  BIGNUMBER_LN10,
} from './types/bignumber/bignumber.js';
export type { BigNumberConfig, RoundingMode } from './types/bignumber/bignumber.js';

// Polymorphic scalar arithmetic (over number | bigint | Complex | Fraction | BigNumber)
export {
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
} from './scalar-arithmetic/scalar.js';
export type { NumericScalar } from './scalar-arithmetic/scalar.js';

// Units (dimensional analysis)
export {
  Unit,
  isUnit as isUnitValue,
  DimensionMismatchError,
  UnitParseError,
  AmbiguousUnitError,
  DIMENSIONLESS,
  dim,
  unitReadingSearchSteps,
  MAX_UNIT_STRING_LENGTH,
} from './types/unit/unit-reexports.js';
export type {
  Dimensions,
  UnitDef,
  UnitInstance,
  UnitReadingFactor,
} from './types/unit/unit-reexports.js';
export {
  UNIT_EXACT_SCALE,
  PI_EXACT_SCALE,
  LN2_EXACT_SCALE,
  NAMED_IRRATIONALS,
  namedIrrationalScale,
  irrationalPower,
  isRationalScale,
  decimalExactScale,
  exactScaleOf,
  binaryExactScale,
  ratioExactScale,
  multiplyExactScales,
  divideExactScales,
  powerExactScale,
  addExactScales,
  exactScalesEqual,
  exactScaleToNumber,
  clearExactScaleNumberCache,
  exactScaleNumberCacheSize,
  formatExactScale,
  readScaleExpression,
  NAMED_SCALES,
  UNIT_ROWS,
  UNIT_ROW_ALIASES,
  REFUSED_UNIT_SPELLINGS,
  AMBIGUOUS_UNIT_SPELLINGS,
  namedExactScale,
  readUnitScale,
  getUnitRow,
  unitRowExactScale,
  unitRowValue,
  unitRowExactOffset,
  UNIT_PREFIX_SETS,
  unitPrefixExactScale,
  getUnitPrefix,
} from './types/unit/unit-reexports.js';
export type {
  ExactScale,
  IrrationalName,
  IrrationalPowers,
  UnitRow,
  UnitBaseKey,
  UnitPrefixSetKey,
  UnitPrefix,
} from './types/unit/unit-reexports.js';
export {
  UNIT_DIMENSION_LENGTH,
  SI_DIMENSION_LENGTH,
  toSiDimensions,
  toSiDimensionVector,
  fromSiDimensions,
  fromSiDimensionVector,
} from './types/unit/unit-reexports.js';
export type {
  SiDimensionVector,
  SiDimensionOptions,
  SiDimensionExponent,
} from './types/unit/unit-reexports.js';
export {
  BASE_UNITS,
  DERIVED_UNITS,
  ALL_UNITS,
  UNIT_ALIASES,
  getUnitDef,
} from './types/unit/unit-definitions.js';
export { SI_PREFIXES, BEST_PREFIXES, getPrefix } from './types/unit/unit-prefixes.js';
export {
  physical_constants,
  scipyConstants,
  value,
  constantUnit,
  constantPrecision,
  find,
  findConstant,
  convert_temperature,
  lambda2nu,
  nu2lambda,
  quetta,
  ronna,
  yotta,
  zetta,
  exa,
  peta,
  tera,
  giga,
  mega,
  kilo,
  hecto,
  deka,
  deci,
  centi,
  milli,
  micro,
  nano,
  pico,
  femto,
  atto,
  zepto,
  yocto,
  ronto,
  quecto,
  kibi,
  mebi,
  gibi,
  tebi,
  pebi,
  exbi,
  zebi,
  yobi,
  barrel,
  bbl,
  blob,
  Btu_th,
  calorie_IT,
  carat,
  fermi,
  fluid_ounce_imp,
  gallon_imp,
  mach,
  micron,
  mmHg,
  nautical_mile,
  slug,
  survey_foot,
  survey_mile,
  ton_TNT,
  troy_ounce,
  troy_pound,
  BUILTIN_UNIT_SYSTEMS,
  $UnitSystem,
  unitSystems,
  getUnitSystem,
  setUnitSystem,
  newUnitSystem,
  removeUnitSystem,
  removeUnit,
  toSI,
  toUnitSystem,
  findUnits,
  unitInfo,
  checkUnits,
  separateUnits,
  prepareUnitAxis,
  Quantity,
  QuantityMagnitude,
  QuantityUnit,
  MixedMagnitude,
  isMixedMagnitude,
  QuantityArray,
  isQuantityArray,
  IndependentUnitDimension,
  isIndependentUnitDimension,
  IndependentPhysicalQuantity,
  isIndependentPhysicalQuantity,
  QuantityVariable,
  isQuantityVariable,
  QuantityVariableCanonicalUnit,
  QuantityVariableDimensions,
  QuantityVariableIdentifier,
  QuantityVariablePhysicalQuantity,
  TargetUnits,
  NondimensionalizationTransform,
  Around,
  isAround,
  AroundReplace,
  MeanAround,
  VectorAround,
  isVectorAround,
  CURRENCY_DIMENSION,
  CURRENCY_META,
  money,
  isCurrencyAmount,
  CurrencyConvert,
  setExchangeRates,
  getExchangeRates,
  resetExchangeRates,
  InflationAdjust,
  UnitaryMatrix,
  UnitaryMatrixQ,
  evaluateWithUnits,
  symbolicUnits,
} from './types/unit/unit-reexports.js';
export type {
  PhysicalConstantEntry,
  TemperatureScale,
  NumericArrayInput,
  UnitSystemAccessor,
  NewUnitSystemOptions,
  UnitSystemSummary,
  RemoveUnitOptions,
  FindUnitsOptions,
  UnitInfoResult,
  CheckUnitsResult,
  SeparatedUnits,
  PreparedUnitAxis,
  QuantitySeriesLike,
  MixedMagnitudeValue,
  QuantityArrayValue,
  DimensionPowerPair,
  IndependentUnitDimensionValue,
  IndependentPhysicalQuantityValue,
  QuantityVariableValue,
  TargetUnitsSpec,
  NondimensionalVariableInput,
  NondimensionalizationOptions,
  DimensionlessGroup,
  NondimensionalizationResult,
  AroundValue,
  VectorAroundValue,
  VectorAroundUncertainty,
  AroundBinding,
  CurrencyMeta,
  CurrencyConvertOptions,
  CurrencyAmount,
  InflationAdjustOptions,
  ComplexOrReal,
  UnitaryMatrixInput,
  UnitaryMatrixOptions,
  SymbolicUnitsResult,
  EvaluateWithUnitsOptions,
} from './types/unit/unit-reexports.js';

// =============================================================================
// typed-function integration
// =============================================================================

export {
  // typed-function instance and factory
  mathTyped,
  createMathTSTyped,
  typed,
  create,
  createTypedFunction,
  TypeRegistry,

  // Type definitions and conversions for runtime dispatch
  MATHTS_TYPES,
  MATHTS_CONVERSIONS,

  // Primitive type test functions
  isNumber,
  isBoolean,
  isString,
  isBigInt,
  isArray,
  isFunction,
  isObject,
  isNull,
  isUndefined,

  // Matrix type test functions (duck typing until Matrix class)
  isMatrix,
  isDenseMatrix,
  isSparseMatrix,

  // Unit type test function
  isUnit,

  // WASM support for typed-function
  initTypedWasm,
  isTypedWasmAvailable,

  // Type compatibility bridge for mathjs duck-typing
  registerNativeTypes,
} from './typed-function/index.js';

export type {
  TypedFunction,
  TypedInstance,
  TypeDef,
  ConversionDef,
  SignatureFunction,
  ReferTo,
  ReferToSelf,
} from './typed-function/index.js';

// =============================================================================
// Factory pattern
// =============================================================================

export {
  FunctionRegistry,
  createFactory,
  registry,
  math,
  DEFAULT_CONFIG,
} from './function-registry/index.js';

export type {
  MathTSConfig,
  FactoryFunction,
  FactoryDependencies,
  FactoryImport,
} from './function-registry/index.js';

// mathjs-shaped `factory(name, dependencies, create, meta?)` helper (#1820). The
// same function `/internal` exports; only `factory` is named here, because
// `./factory-substrate/runtime/factory.js` also exports a `create` that would collide with the
// typed-function `create` above, and its `FactoryFunction` type differs from the
// registry `FactoryFunction` exported from `./function-registry/index.js`.
export { factory } from './factory-substrate/runtime/factory.js';

// mathjs scope maps (#1822): the same classes `/internal` exports.
export { ObjectWrappingMap, PartitionedMap } from './collections/map.js';

// =============================================================================
// Version
// =============================================================================

// Injected at build time by tsdown's `define` (see tsdown.config.ts) from this
// package's package.json version, so VERSION can never drift from the published
// version. `declare` keeps tsc/eslint happy; the annotation keeps the emitted
// .d.ts a plain `string`.
//
// Bun can still evaluate this file as source (root `tsconfig.json` `paths` map
// `@danielsimonjr/mathts-core` → `core/src`, and `docs:functions` may load that
// graph). Then `__PKG_VERSION__` is a free identifier: fall back to the global
// that `bun-test-preload` / `docs:functions` set.
declare const __PKG_VERSION__: string;
export const VERSION: string = readDefinedPkgVersion();

function readDefinedPkgVersion(): string {
  try {
    return __PKG_VERSION__;
  } catch (error) {
    if (error instanceof ReferenceError) {
      // tsdown `define` rewrites the identifier `__PKG_VERSION__` even on
      // `globalThis.__PKG_VERSION__`, which would emit `globalThis."0.30.3"`.
      const injected = (globalThis as Record<string, unknown>)[['__PKG', 'VERSION__'].join('_')];
      if (typeof injected === 'string') return injected;
    }
    throw error;
  }
}

// Numerically stable reduction primitives (pairwise / Neumaier summation, scaled 2-norm).
// `sum`, `mean`, `std` and `norm` are only as good as how they accumulate.
export {
  pairwiseSum,
  pairwiseSumChecked,
  pairwiseDotChecked,
  neumaierSum,
  norm2,
  pairwiseDot,
  scaledDistance,
  neumaierCumsum,
  sumSquaredDeviations,
  sumSquaredDeviationsChecked,
  SQUARES_SAFE_MIN,
  ROOT_SAFE_MIN,
  squareSumsKeepDigits,
  powerOfTwoBelow,
  powerOfTwoScaleOf,
  scaleForVariance,
  divideByScale,
  stdFromSquaredDeviations,
  extrema,
} from './numeric/stable.js';
export type { Extrema } from './numeric/stable.js';
export {
  mulberry32,
  boxMuller,
  createSeededRng,
  createSeededRngFromState,
  type SeededRng,
  type SeededRngState,
} from './numeric/rng.js';
export { rowMajorStrides } from './numeric/strides.js';

// Deterministic mode (process-wide switch for reproducible implicit routing)
export { setDeterministic, isDeterministic } from './config/deterministic.js';

// Numeric precision, machine limits, predicates, real exponent, rational decomposition, and chop (#1607, #1605)
export {
  MACHINE_EPSILON,
  machineEpsilon,
  machinePrecision,
  maxMachineNumber,
  minMachineNumber,
  maxNumber,
  minNumber,
  minPrecision,
  maxPrecision,
  maxExtraPrecision,
  precision,
  accuracy,
  setPrecision,
  setAccuracy,
  digits,
  inexactNumberQ,
  realValuedNumberQ,
  realExponent,
  numeratorDenominator,
  chop,
} from './numeric/precision.js';
export type {
  PrecisionScalar,
  RationalInput,
  MappableMatrix,
  PrecisionInput,
  PrecisionResult,
  ChopInput,
} from './numeric/precision.js';
