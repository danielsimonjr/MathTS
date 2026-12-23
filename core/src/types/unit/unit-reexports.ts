/**
 * The core `Unit` — now the single, feature-complete implementation under
 * `./` (this folder, the mathjs-derived Unit relocated into core by the Unit merge).
 *
 * This module previously held a separate, simpler `Unit` class (canonical-value
 * subset). That has been RETIRED: the two Unit implementations are one now. This
 * file preserves the historical public surface — `Unit`, the typed error classes,
 * `isUnit`, and the dimension helpers — by re-exporting them, so
 * `@danielsimonjr/mathts-core` consumers see no import churn.
 *
 * Behavioral notes for callers of the former core `Unit`:
 * - Arithmetic (`add`/`sub`/`mul`/`div`) is done at the OPERATOR level (via the
 *   `functions` package `add`/`subtract`/`multiply`/`divide`), not as Unit methods.
 * - `equalBase(other)` replaces the former `dimensionsEqual(other)`.
 * - Dimensions are a 9-element exponent array (incl. angle + bit), not a struct.
 * - `toBest()`, `to()`, `toSI()`, `simplify()`, `format()`, unit systems,
 *   `createUnit`, physical constants, and `°C`/`°F` parsing are all supported.
 * - `fromJSON` accepts both the `{ mathjs, … }` and the old `{ mathts, … }` envelopes.
 *
 * @module @danielsimonjr/mathts-core/types/unit/unit-reexports
 */

// The merged Unit (a ready-instantiated class) + its factory. `UnitInstance` is the
// instance type — use it in type position (`(u: UnitInstance)`), since the merged
// `Unit` is a value (an instantiated constructor), not a class name that doubles as a type.
export { Unit, createUnitClass, unitReadingSearchSteps, MAX_UNIT_STRING_LENGTH } from './index.js';
import type { UnitInstance } from './index.js';
export type { UnitInstance, UnitReadingFactor } from './index.js';
/** Merged with the {@link Unit} value so `Unit` works in type position (TS2749). */
export interface Unit extends UnitInstance {}

// Exact unit scales and the one built-in unit table.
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
} from './index.js';
export type {
  ExactScale,
  IrrationalName,
  IrrationalPowers,
  UnitRow,
  UnitBaseKey,
  UnitPrefixSetKey,
  UnitPrefix,
} from './index.js';

// Typed error classes — `catch (e) { e instanceof UnitParseError }` still works.
export { AmbiguousUnitError, DimensionMismatchError, UnitParseError } from './errors.js';

// Duck-typed guard (works across module boundaries and on the merged Unit).
export { isUnit } from '../../type-guards/is.js';

// Dimension helpers — unchanged, sourced from their canonical home.
export { DIMENSIONLESS, dim } from './unit-definitions.js';
export type { Dimensions, UnitDef } from './unit-definitions.js';

// Length-10 Unit exponents ↔ the 7 SI base dimensions.
export {
  UNIT_DIMENSION_LENGTH,
  SI_DIMENSION_LENGTH,
  toSiDimensions,
  toSiDimensionVector,
  fromSiDimensions,
  fromSiDimensionVector,
} from './si-dimension-vector.js';
export type {
  SiDimensionVector,
  SiDimensionOptions,
  SiDimensionExponent,
} from './si-dimension-vector.js';

// SciPy-compatible CODATA 2022 constants table, prefixes, and unit conversion constants.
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
} from './scipy-constants.js';
export type {
  PhysicalConstantEntry,
  TemperatureScale,
  NumericArrayInput,
} from './scipy-constants.js';

// Unit systems registry, inspection, compatibility checking, separation, and plot axis prep.
export {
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
} from './unit-systems.js';
export type {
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
} from './unit-systems.js';

// Wolfram-style Quantity, QuantityArray, MixedMagnitude, QuantityVariable, TargetUnits,
// NondimensionalizationTransform, and Around uncertainty propagation.
export {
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
} from './quantities.js';
export type {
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
  AroundBinding,
} from './quantities.js';
export { VectorAround, type VectorAroundUncertainty } from './vector-around.js';
export { isVectorAround, type VectorAroundValue } from './covariance-propagation.js';

// Money dimension, currency conversion, and inflation adjustment.
export {
  CURRENCY_DIMENSION,
  CURRENCY_META,
  money,
  isCurrencyAmount,
  CurrencyConvert,
  setExchangeRates,
  getExchangeRates,
  resetExchangeRates,
  InflationAdjust,
} from './currency.js';
export type {
  CurrencyMeta,
  CurrencyConvertOptions,
  CurrencyAmount,
  InflationAdjustOptions,
} from './currency.js';

// Unitary matrix predicate and constructor/polar factor.
export { UnitaryMatrix, UnitaryMatrixQ } from './unitary.js';
export type { ComplexOrReal, UnitaryMatrixInput, UnitaryMatrixOptions } from './unitary.js';

// Unit-aware symbolic evaluation and dimensional propagation.
export { evaluateWithUnits, symbolicUnits } from './symbolic-units.js';
export type { SymbolicUnitsResult, EvaluateWithUnitsOptions } from './symbolic-units.js';
