/**
 * Typed Unit Functions
 *
 * Polymorphic dimensional-analysis operations dispatched through
 * `mathTyped`. Wraps the {@link Unit} value type from
 * `@danielsimonjr/mathts-core`:
 *
 *  - `to(value, target)` — convert a Unit (or construct one) to a target
 *    notation. Throws on dimension mismatch.
 *  - `toBest(value)` — pick the unit (with SI prefix) that gives the
 *    magnitude closest to 1.
 *
 * Both functions accept either a `Unit` instance or a `(value, notation)`
 * pair (the latter just constructs a `Unit` on the fly).
 *
 * @packageDocumentation
 */

import { mathTyped } from '@danielsimonjr/mathts-core';
// The single, merged Unit. `Unit` (the value) constructs it; `UnitInstance` is the
// instance type used in signatures.
import { Unit, type UnitInstance } from '@danielsimonjr/mathts-core';
import { arraySize, broadcastSizes, broadcastTo } from '@danielsimonjr/mathts-core/internal';

/** A matrix operand of `to`: its entries as an array, and a matrix of its own kind for a result. */
interface UnitMatrix {
  isMatrix: true;
  toArray(): unknown[];
  create(data: unknown[]): unknown;
}

function isUnitMatrix(x: unknown): x is UnitMatrix {
  return (x as { isMatrix?: unknown } | null)?.isMatrix === true;
}

/** Apply `f` to the entries of two nested arrays of one size. */
function zipNested(a: unknown, b: unknown, f: (x: unknown, y: unknown) => unknown): unknown {
  if (!Array.isArray(a)) return f(a, b);
  const bs = b as unknown[];
  return a.map((x, i) => zipNested(x, bs[i], f));
}

/**
 * `to` with a collection on either side, element by element (mathjs builds the same forms with
 * its matrix algorithm suite): a collection and one target, one unit and a collection of targets,
 * or two collections, which broadcast to their common size. The result is a matrix of the kind of
 * the matrix operand (the first one when both are matrices), else an Array.
 *
 * @param value - The units, or one unit.
 * @param target - The target units or notations, or one target.
 * @param one - `to` of one unit and one target.
 * @returns The converted units, in the container described above.
 * @throws Error when two collections do not broadcast.
 */
function toCollection(
  value: unknown,
  target: unknown,
  one: (v: unknown, t: unknown) => unknown
): unknown {
  const values = isUnitMatrix(value) ? value.toArray() : value;
  const targets = isUnitMatrix(target) ? target.toArray() : target;
  let out: unknown;
  if (!Array.isArray(targets)) {
    out = zipNested(values, values, (v) => one(v, targets));
  } else if (!Array.isArray(values)) {
    out = zipNested(targets, targets, (t) => one(values, t));
  } else {
    const size = broadcastSizes(arraySize(values), arraySize(targets));
    out = zipNested(broadcastTo(values, size), broadcastTo(targets, size), one);
  }
  const owner = isUnitMatrix(value) ? value : isUnitMatrix(target) ? target : undefined;
  return owner === undefined ? out : owner.create(out as unknown[]);
}

// =============================================================================
// to(value, target)
// =============================================================================

/**
 * Convert a quantity to a target unit notation.
 *
 * Dispatches over:
 *
 *  - `(Unit, string)` — convert an existing Unit to the target.
 *  - `(number, string)` — construct a Unit from a bare numeric value with
 *    the given notation. (No conversion happens — the result simply *labels*
 *    the value with the target notation. Useful for entering a quantity
 *    into the unit system.)
 *  - an Array or a Matrix on either side — element by element; two collections
 *    broadcast to their common size. A Matrix operand gives a Matrix.
 *
 * @example
 * ```ts
 * to(new Unit(1, 'm'), 'ft');       // 1 m → 3.28084 ft
 * to(20, '°C');                     // construct: 20 °C
 * to([new Unit(2, 'm'), new Unit(3, 'cm')], 'cm'); // [200 cm, 3 cm]
 * to(new Unit(2, 'm'), ['cm', 'mm']);              // [200 cm, 2000 mm]
 * ```
 *
 * @throws {DimensionMismatchError} when converting between incompatible
 *   dimension vectors (e.g. metres to seconds).
 */
export const to = mathTyped('to', {
  'Unit, string': (value: UnitInstance, target: string): UnitInstance => value.to(target),
  // Expression `5 km to m` evaluates the target as a valueless Unit symbol, not a string.
  'Unit, Unit': (value: UnitInstance, target: UnitInstance): UnitInstance => value.to(target),
  'number, string': (value: number, target: string): UnitInstance => new Unit(value, target),
  // A collection of units, or of targets, converts element by element.
  'Array | Matrix, string | Unit | Array | Matrix': (value: unknown, target: unknown): unknown =>
    toCollection(value, target, (v, t) => to(v as UnitInstance, t as string)),
  'Unit | number, Array | Matrix': (value: UnitInstance | number, target: unknown): unknown =>
    toCollection(value, target, (v, t) => to(v as UnitInstance, t as string)),
});

// =============================================================================
// toBest(value)
// =============================================================================

function toBestOf(
  value: UnitInstance,
  units: string | Array<string | UnitInstance>,
  options?: Parameters<UnitInstance['toBest']>[1]
): UnitInstance {
  return value.toBest(typeof units === 'string' ? units.split(',') : units, options);
}

/**
 * Pick a unit-of-magnitude representation that places the displayed value
 * closest to 1.
 *
 * For example, `0.0001 m` becomes `0.1 mm`, and `1500 g` (canonical
 * `1.5 kg`) becomes `1.5 kg`.
 *
 * @example
 * ```ts
 * toBest(new Unit(0.0001, 'm'));    // 0.1 mm
 * toBest(new Unit(1000, 'g'));      // 1 kg
 * ```
 */
export const toBest = mathTyped('toBest', {
  Unit: (value: UnitInstance): UnitInstance => value.toBest(),
  'Unit, string | Array': toBestOf,
  'Unit, string | Array, Object': toBestOf,
});

// =============================================================================
// Barrel
// =============================================================================

/**
 * All typed unit functions combined.
 */
export const typedUnit = {
  to,
  toBest,
};

// Re-export expanded unit-system, physical-constant, quantity, currency,
// symbolic-unit, and unitary-matrix APIs from `@danielsimonjr/mathts-core`.
export {
  getUnitDef,
  physical_constants,
  scipyConstants,
  value,
  constantUnit,
  precision,
  constantPrecision,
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
} from '@danielsimonjr/mathts-core';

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
} from '@danielsimonjr/mathts-core';
