/**
 * Wolfram-style Quantity, QuantityMagnitude, QuantityUnit, MixedMagnitude,
 * QuantityArray, QuantityVariable family, IndependentPhysicalQuantity,
 * IndependentUnitDimension, TargetUnits, NondimensionalizationTransform
 * (Buckingham pi theorem), and Around / AroundReplace / MeanAround.
 *
 * @module @danielsimonjr/mathts-core/types/unit/quantities
 */

import { isUnit } from '../../type-guards/is.js';
import { gcdBigInt } from '../bigint-gcd.js';
import { Unit } from './index.js';
import { DimensionMismatchError, UnitParseError } from './errors.js';
import { toSiDimensions, type SiDimensionVector } from './si-dimension-vector.js';
import type { Dimensions } from './unit-definitions.js';
import { toUnitSystem } from './unit-systems.js';
import type { Numeric, UnitInstance } from './unit-types.js';
import type { AroundValue } from './around-value.js';
import {
  isVectorAround,
  propagateCovariance,
  type VectorAroundValue,
} from './covariance-propagation.js';

// =============================================================================
// MixedMagnitude
// =============================================================================

/** Compound magnitude representing a list of sub-unit values (e.g. `[5, 11]` for `5 ft 11 in`). */
export interface MixedMagnitudeValue {
  /** Brand tag for {@link isMixedMagnitude}. */
  readonly isMixedMagnitude: true;
  /** Component numeric magnitudes in order. */
  readonly values: readonly number[];
  /** Number of components. */
  readonly length: number;
  /** Combine these magnitudes with matching unit strings into one `Unit`. */
  toUnit(units: readonly string[]): UnitInstance;
  /** Test component-wise equality with another `MixedMagnitudeValue`. */
  equals(other: MixedMagnitudeValue): boolean;
  /** Human-readable representation. */
  toString(): string;
}

/**
 * Type guard for {@link MixedMagnitudeValue}.
 *
 * @param value - Candidate value
 * @returns `true` if `value` was created by {@link MixedMagnitude}
 */
export function isMixedMagnitude(value: unknown): value is MixedMagnitudeValue {
  return (
    value !== null &&
    typeof value === 'object' &&
    'isMixedMagnitude' in value &&
    (value as { isMixedMagnitude?: unknown }).isMixedMagnitude === true
  );
}

/**
 * Construct a mixed-unit magnitude list (Wolfram `MixedMagnitude`).
 * Combine with unit names via {@link Quantity} or `.toUnit(units)`, or split an
 * existing `Unit` via `u.splitUnit(units)`.
 *
 * @param values - Non-empty array of numeric component values
 * @returns Frozen {@link MixedMagnitudeValue}
 * @throws TypeError if `values` is not an array of numbers
 * @throws RangeError if `values` is empty
 */
export function MixedMagnitude(values: readonly number[]): MixedMagnitudeValue {
  if (!Array.isArray(values)) {
    throw new TypeError('MixedMagnitude: values must be an array of numbers');
  }
  if (values.length === 0) {
    throw new RangeError('MixedMagnitude: values must not be empty');
  }
  for (const v of values) {
    if (typeof v !== 'number') {
      throw new TypeError('MixedMagnitude: every entry must be a number');
    }
  }
  const frozenValues = Object.freeze(values.slice());
  return Object.freeze({
    isMixedMagnitude: true as const,
    values: frozenValues,
    length: frozenValues.length,
    toUnit(units: readonly string[]): UnitInstance {
      if (!Array.isArray(units) || units.length !== frozenValues.length) {
        throw new RangeError(
          `MixedMagnitude.toUnit: expected ${frozenValues.length} unit names, received ${Array.isArray(units) ? units.length : 'non-array'}`
        );
      }
      let acc: UnitInstance | null = null;
      for (let i = 0; i < frozenValues.length; i++) {
        const unitName = units[i];
        if (typeof unitName !== 'string' || unitName.trim() === '') {
          throw new TypeError(
            `MixedMagnitude.toUnit: unit at index ${i} must be a non-empty string`
          );
        }
        const part = new Unit(frozenValues[i]!, unitName);
        if (acc === null) {
          acc = part;
        } else {
          if (!acc.equalBase(part)) {
            throw new DimensionMismatchError(
              `MixedMagnitude.toUnit: unit "${unitName}" is incompatible with "${units[0]}"`
            );
          }
          acc = acc.add(part);
        }
      }
      const lastUnit = units[units.length - 1]!;
      return acc!.to(lastUnit);
    },
    equals(other: MixedMagnitudeValue): boolean {
      if (!isMixedMagnitude(other) || other.values.length !== frozenValues.length) return false;
      return frozenValues.every((v, i) => Object.is(v, other.values[i]));
    },
    toString(): string {
      return `MixedMagnitude([${frozenValues.join(', ')}])`;
    },
  });
}

// =============================================================================
// QuantityArray
// =============================================================================

/** Vectorized homogeneous quantity container (Wolfram `QuantityArray`). */
export interface QuantityArrayValue {
  /** Brand tag for {@link isQuantityArray}. */
  readonly isQuantityArray: true;
  /** Stored numeric magnitudes (flat `number[]`). */
  readonly magnitudes: readonly number[];
  /** Display unit string shared by all entries. */
  readonly unit: string;
  /** Dimensions of the container (e.g. `[n]` for 1-D or `[rows, cols]` for 2-D). */
  readonly shape: readonly number[];
  /** Total element count. */
  readonly length: number;
  /** Convert every entry to `targetUnit` in a single vectorized pass. */
  to(targetUnit: string | UnitInstance): QuantityArrayValue;
  /** Return numeric magnitudes in the current unit or converted to `targetUnit`. */
  toNumeric(targetUnit?: string | UnitInstance): number[];
  /** Convert every entry to SI base units. */
  toSI(): QuantityArrayValue;
  /** Expand into an array of individual `Unit` instances. */
  toUnits(): UnitInstance[];
  /** Access the `Unit` at flat index `index`. */
  at(index: number): UnitInstance;
  /** Elementwise addition with another compatible `QuantityArray` or scalar `Unit`. */
  add(other: QuantityArrayValue | UnitInstance): QuantityArrayValue;
  /** Elementwise subtraction with another compatible `QuantityArray` or scalar `Unit`. */
  subtract(other: QuantityArrayValue | UnitInstance): QuantityArrayValue;
  /** Multiply every magnitude by a dimensionless scalar `factor`. */
  scale(factor: number): QuantityArrayValue;
  /** Sum of all elements as a `Unit`. */
  sum(): UnitInstance;
  /** Arithmetic mean of all elements as a `Unit`. */
  mean(): UnitInstance;
  /** Minimum element as a `Unit`. */
  min(): UnitInstance;
  /** Maximum element as a `Unit`. */
  max(): UnitInstance;
  /** Human-readable representation. */
  toString(): string;
}

/**
 * Type guard for {@link QuantityArrayValue}.
 *
 * @param value - Candidate value
 * @returns `true` if `value` was created by {@link QuantityArray}
 */
export function isQuantityArray(value: unknown): value is QuantityArrayValue {
  return (
    value !== null &&
    typeof value === 'object' &&
    'isQuantityArray' in value &&
    (value as { isQuantityArray?: unknown }).isQuantityArray === true
  );
}

function normalizeUnitString(u: string | UnitInstance, caller: string): string {
  if (isUnit(u)) return u.formatUnits();
  if (typeof u === 'string') {
    const trimmed = u.trim();
    if (trimmed === '') return '';
    // Validate that the unit parses cleanly
    return Unit.parse(trimmed).formatUnits();
  }
  throw new TypeError(`${caller}: unit must be a string or Unit instance`);
}

function convertMagnitudesVector(
  values: readonly number[],
  fromUnit: string,
  toUnit: string
): number[] {
  if (fromUnit === toUnit) return values.slice();
  if (fromUnit === '' && toUnit === '') return values.slice();
  if (fromUnit === '' || toUnit === '') {
    const srcProbe = fromUnit ? new Unit(1, fromUnit) : new Unit(1);
    const dstProbe = toUnit ? Unit.parse(toUnit) : new Unit(1);
    if (!srcProbe.equalBase(dstProbe)) {
      throw new DimensionMismatchError(
        `QuantityArray: cannot convert "${fromUnit || 'dimensionless'}" to "${toUnit || 'dimensionless'}"`
      );
    }
  }
  const srcParsed = Unit.parse(fromUnit);
  const dstParsed = Unit.parse(toUnit);
  const isLog =
    srcParsed.units.some((c) => c.unit.logarithmic !== undefined) ||
    dstParsed.units.some((c) => c.unit.logarithmic !== undefined);
  if (isLog) {
    return values.map((v) => {
      const converted = new Unit(v, fromUnit).toNumeric(toUnit);
      return typeof converted === 'number' ? converted : Number(converted);
    });
  }
  const zeroOut = new Unit(0, fromUnit).toNumeric(toUnit);
  const oneOut = new Unit(1, fromUnit).toNumeric(toUnit);
  const offset = typeof zeroOut === 'number' ? zeroOut : Number(zeroOut);
  const slope = (typeof oneOut === 'number' ? oneOut : Number(oneOut)) - offset;
  return values.map((v) => v * slope + offset);
}

function flattenMagnitudes(
  input: readonly number[] | readonly (readonly number[])[] | Float64Array,
  caller: string
): { flat: number[]; shape: number[] } {
  if (input instanceof Float64Array) {
    return { flat: Array.from(input), shape: [input.length] };
  }
  if (!Array.isArray(input)) {
    throw new TypeError(`${caller}: magnitudes must be a number array, 2-D array, or Float64Array`);
  }
  if (input.length === 0) {
    return { flat: [], shape: [0] };
  }
  const first = input[0];
  if (Array.isArray(first)) {
    const cols = first.length;
    const flat: number[] = [];
    for (let r = 0; r < input.length; r++) {
      const row = input[r];
      if (!Array.isArray(row) || row.length !== cols) {
        throw new RangeError(`${caller}: 2-D magnitudes array must be rectangular`);
      }
      for (const v of row) {
        if (typeof v !== 'number') {
          throw new TypeError(`${caller}: every magnitude must be a number`);
        }
        flat.push(v);
      }
    }
    return { flat, shape: [input.length, cols] };
  }
  const flat: number[] = [];
  for (const v of input) {
    if (typeof v !== 'number') {
      throw new TypeError(`${caller}: every magnitude must be a number`);
    }
    flat.push(v);
  }
  return { flat, shape: [flat.length] };
}

function buildQuantityArray(
  flat: readonly number[],
  shape: readonly number[],
  unitStr: string
): QuantityArrayValue {
  const frozenFlat = Object.freeze(flat.slice());
  const frozenShape = Object.freeze(shape.slice());

  const self: QuantityArrayValue = Object.freeze({
    isQuantityArray: true as const,
    magnitudes: frozenFlat,
    unit: unitStr,
    shape: frozenShape,
    length: frozenFlat.length,

    to(targetUnit: string | UnitInstance): QuantityArrayValue {
      const dst = normalizeUnitString(targetUnit, 'QuantityArray.to');
      const converted = convertMagnitudesVector(frozenFlat, unitStr, dst);
      return buildQuantityArray(converted, frozenShape, dst);
    },

    toNumeric(targetUnit?: string | UnitInstance): number[] {
      if (targetUnit === undefined) return frozenFlat.slice();
      const dst = normalizeUnitString(targetUnit, 'QuantityArray.toNumeric');
      return convertMagnitudesVector(frozenFlat, unitStr, dst);
    },

    toSI(): QuantityArrayValue {
      if (unitStr === '') return buildQuantityArray(frozenFlat, frozenShape, '');
      const siUnit = new Unit(1, unitStr).toSI().formatUnits();
      return self.to(siUnit);
    },

    toUnits(): UnitInstance[] {
      return frozenFlat.map((v) => (unitStr ? new Unit(v, unitStr) : new Unit(v)));
    },

    at(index: number): UnitInstance {
      if (!Number.isInteger(index) || index < 0 || index >= frozenFlat.length) {
        throw new RangeError(
          `QuantityArray.at: index ${index} out of bounds for length ${frozenFlat.length}`
        );
      }
      const v = frozenFlat[index]!;
      return unitStr ? new Unit(v, unitStr) : new Unit(v);
    },

    add(other: QuantityArrayValue | UnitInstance): QuantityArrayValue {
      if (isQuantityArray(other)) {
        if (other.length !== frozenFlat.length) {
          throw new RangeError(
            `QuantityArray.add: length mismatch (${frozenFlat.length} vs ${other.length})`
          );
        }
        const rhs = other.toNumeric(unitStr);
        return buildQuantityArray(
          frozenFlat.map((v, i) => v + rhs[i]!),
          frozenShape,
          unitStr
        );
      }
      if (isUnit(other)) {
        const rhsNum = unitStr ? other.toNumeric(unitStr) : other.toNumeric();
        const delta = typeof rhsNum === 'number' ? rhsNum : Number(rhsNum);
        return buildQuantityArray(
          frozenFlat.map((v) => v + delta),
          frozenShape,
          unitStr
        );
      }
      throw new TypeError('QuantityArray.add: operand must be a QuantityArray or Unit');
    },

    subtract(other: QuantityArrayValue | UnitInstance): QuantityArrayValue {
      if (isQuantityArray(other)) {
        if (other.length !== frozenFlat.length) {
          throw new RangeError(
            `QuantityArray.subtract: length mismatch (${frozenFlat.length} vs ${other.length})`
          );
        }
        const rhs = other.toNumeric(unitStr);
        return buildQuantityArray(
          frozenFlat.map((v, i) => v - rhs[i]!),
          frozenShape,
          unitStr
        );
      }
      if (isUnit(other)) {
        const rhsNum = unitStr ? other.toNumeric(unitStr) : other.toNumeric();
        const delta = typeof rhsNum === 'number' ? rhsNum : Number(rhsNum);
        return buildQuantityArray(
          frozenFlat.map((v) => v - delta),
          frozenShape,
          unitStr
        );
      }
      throw new TypeError('QuantityArray.subtract: operand must be a QuantityArray or Unit');
    },

    scale(factor: number): QuantityArrayValue {
      if (typeof factor !== 'number') {
        throw new TypeError('QuantityArray.scale: factor must be a number');
      }
      return buildQuantityArray(
        frozenFlat.map((v) => v * factor),
        frozenShape,
        unitStr
      );
    },

    sum(): UnitInstance {
      let total = 0;
      for (const v of frozenFlat) total += v;
      return unitStr ? new Unit(total, unitStr) : new Unit(total);
    },

    mean(): UnitInstance {
      if (frozenFlat.length === 0) {
        throw new RangeError('QuantityArray.mean: cannot compute mean of empty QuantityArray');
      }
      let total = 0;
      for (const v of frozenFlat) total += v;
      const avg = total / frozenFlat.length;
      return unitStr ? new Unit(avg, unitStr) : new Unit(avg);
    },

    min(): UnitInstance {
      if (frozenFlat.length === 0) {
        throw new RangeError('QuantityArray.min: cannot compute min of empty QuantityArray');
      }
      let best = frozenFlat[0]!;
      for (let i = 1; i < frozenFlat.length; i++) {
        const v = frozenFlat[i]!;
        if (Number.isNaN(v) || v < best) best = v;
      }
      return unitStr ? new Unit(best, unitStr) : new Unit(best);
    },

    max(): UnitInstance {
      if (frozenFlat.length === 0) {
        throw new RangeError('QuantityArray.max: cannot compute max of empty QuantityArray');
      }
      let best = frozenFlat[0]!;
      for (let i = 1; i < frozenFlat.length; i++) {
        const v = frozenFlat[i]!;
        if (Number.isNaN(v) || v > best) best = v;
      }
      return unitStr ? new Unit(best, unitStr) : new Unit(best);
    },

    toString(): string {
      return `QuantityArray([${frozenFlat.join(', ')}], "${unitStr}")`;
    },
  });

  return self;
}

/**
 * Construct a homogeneous vectorized {@link QuantityArrayValue} (Wolfram `QuantityArray`).
 *
 * @param magnitudes - 1-D array, 2-D rectangular array, or `Float64Array` of numeric magnitudes
 * @param unit - Shared unit string or `Unit` instance
 * @returns Frozen {@link QuantityArrayValue}
 * @throws TypeError on invalid magnitudes or unit type
 * @throws RangeError on ragged 2-D arrays
 */
export function QuantityArray(
  magnitudes: readonly number[] | readonly (readonly number[])[] | Float64Array,
  unit: string | UnitInstance
): QuantityArrayValue {
  const { flat, shape } = flattenMagnitudes(magnitudes, 'QuantityArray');
  const unitStr = normalizeUnitString(unit, 'QuantityArray');
  return buildQuantityArray(flat, shape, unitStr);
}

// =============================================================================
// Quantity, QuantityMagnitude, QuantityUnit
// =============================================================================

function isUnitInstance(value: unknown): value is UnitInstance {
  return (
    isUnit(value) &&
    typeof (value as Partial<UnitInstance>).toNumeric === 'function' &&
    typeof (value as Partial<UnitInstance>).formatUnits === 'function'
  );
}

function isReadonlyArray(value: unknown): value is readonly unknown[] {
  return Array.isArray(value);
}

/**
 * Construct a quantity (Wolfram `Quantity`):
 * - `Quantity('5 km')` parses a unit string into a `Unit`
 * - `Quantity(5, 'km')` creates `new Unit(5, 'km')`
 * - `Quantity(MixedMagnitude([5, 11]), ['ft', 'in'])` combines mixed units
 * - `Quantity([1, 2, 3], 'm')` creates a {@link QuantityArrayValue}
 *
 * @param magnitudeOrExpr - Numeric magnitude, unit string, `MixedMagnitudeValue`, or numeric array
 * @param unit - Unit string, `Unit` instance, or array of unit strings (for `MixedMagnitude`)
 * @returns `UnitInstance` or `QuantityArrayValue`
 * @throws TypeError on unsupported operand types
 */
export function Quantity(expr: string): UnitInstance;
export function Quantity(magnitude: Numeric, unit: string | UnitInstance): UnitInstance;
export function Quantity(mixed: MixedMagnitudeValue, units: readonly string[]): UnitInstance;
export function Quantity(
  magnitudes: readonly number[] | Float64Array,
  unit: string | UnitInstance
): QuantityArrayValue;
export function Quantity(
  magnitudeOrExpr: string | Numeric | MixedMagnitudeValue | readonly number[] | Float64Array,
  unit?: string | UnitInstance | readonly string[]
): UnitInstance | QuantityArrayValue {
  if (typeof magnitudeOrExpr === 'string' && unit === undefined) {
    return Unit.parse(magnitudeOrExpr);
  }
  if (isMixedMagnitude(magnitudeOrExpr)) {
    if (!isReadonlyArray(unit)) {
      throw new TypeError('Quantity: MixedMagnitude requires an array of unit names');
    }
    return magnitudeOrExpr.toUnit(unit as readonly string[]);
  }
  if (isReadonlyArray(magnitudeOrExpr) || magnitudeOrExpr instanceof Float64Array) {
    if (unit === undefined || isReadonlyArray(unit)) {
      throw new TypeError('Quantity: array magnitude requires a single unit string or Unit');
    }
    return QuantityArray(magnitudeOrExpr as readonly number[] | Float64Array, unit);
  }
  if (unit === undefined || isReadonlyArray(unit)) {
    throw new TypeError('Quantity: scalar magnitude requires a unit string or Unit');
  }
  if (
    typeof magnitudeOrExpr === 'number' ||
    typeof magnitudeOrExpr === 'bigint' ||
    typeof magnitudeOrExpr === 'boolean' ||
    (magnitudeOrExpr !== null && typeof magnitudeOrExpr === 'object')
  ) {
    return new Unit(magnitudeOrExpr, unit);
  }
  throw new TypeError('Quantity: unsupported magnitude type');
}

/**
 * Extract the numeric magnitude of a quantity, optionally after converting to
 * `targetUnit` (Wolfram `QuantityMagnitude`).
 *
 * @param quantity - `Unit`, `QuantityArray`, `MixedMagnitude`, array of `Unit`s, or plain `number`
 * @param targetUnit - Optional target unit to convert into before reading magnitude
 * @returns Numeric magnitude (or array of magnitudes for collection inputs)
 * @throws TypeError on unsupported quantity type
 * @throws DimensionMismatchError if `targetUnit` is incompatible
 */
export function QuantityMagnitude(
  quantity: UnitInstance,
  targetUnit?: string | UnitInstance
): Numeric | null;
export function QuantityMagnitude(
  quantity: QuantityArrayValue,
  targetUnit?: string | UnitInstance
): number[];
export function QuantityMagnitude(
  quantity: readonly UnitInstance[],
  targetUnit?: string | UnitInstance
): (Numeric | null)[];
export function QuantityMagnitude(quantity: MixedMagnitudeValue): number[];
export function QuantityMagnitude(quantity: number, targetUnit?: string): number;
export function QuantityMagnitude(
  quantity:
    UnitInstance | QuantityArrayValue | readonly UnitInstance[] | MixedMagnitudeValue | number,
  targetUnit?: string | UnitInstance
): Numeric | null | number[] | (Numeric | null)[] {
  if (isUnitInstance(quantity)) {
    return targetUnit === undefined ? quantity.toNumeric() : quantity.toNumeric(targetUnit);
  }
  if (isQuantityArray(quantity)) {
    return quantity.toNumeric(targetUnit);
  }
  if (isMixedMagnitude(quantity)) {
    return quantity.values.slice();
  }
  if (isReadonlyArray(quantity)) {
    return quantity.map((item) => {
      if (!isUnitInstance(item)) {
        throw new TypeError('QuantityMagnitude: every array element must be a Unit');
      }
      return targetUnit === undefined ? item.toNumeric() : item.toNumeric(targetUnit);
    });
  }
  if (typeof quantity === 'number') {
    if (targetUnit !== undefined && targetUnit !== '') {
      throw new DimensionMismatchError(
        `QuantityMagnitude: cannot convert dimensionless number to "${String(targetUnit)}"`
      );
    }
    return quantity;
  }
  throw new TypeError(
    'QuantityMagnitude: expected a Unit, QuantityArray, MixedMagnitude, Unit array, or number'
  );
}

/**
 * Extract the unit string of a quantity (Wolfram `QuantityUnit`).
 *
 * @param quantity - `Unit`, `QuantityArray`, `QuantityVariable`, or plain `number`
 * @returns Formatted unit string (`''` for dimensionless numbers)
 * @throws TypeError on unsupported input type
 */
export function QuantityUnit(
  quantity: UnitInstance | QuantityArrayValue | QuantityVariableValue | number
): string {
  if (isUnit(quantity)) return quantity.formatUnits();
  if (isQuantityArray(quantity)) return quantity.unit;
  if (isQuantityVariable(quantity)) return quantity.canonicalUnit;
  if (typeof quantity === 'number') return '';
  throw new TypeError('QuantityUnit: expected a Unit, QuantityArray, QuantityVariable, or number');
}

// =============================================================================
// IndependentUnitDimension, IndependentPhysicalQuantity, QuantityVariable*
// =============================================================================

/** One `(dimensionName, exponent)` pair following Wolfram's dimension notation. */
export type DimensionPowerPair = readonly [dimension: string, exponent: number];

/** Custom independent base dimension token (Wolfram `IndependentUnitDimension`). */
export interface IndependentUnitDimensionValue {
  /** Brand tag for {@link isIndependentUnitDimension}. */
  readonly isIndependentUnitDimension: true;
  /** Dimension name (e.g. `'MoneyUnit'`, `'WidgetUnit'`). */
  readonly name: string;
  /** Canonical dimension power list `[[name, 1]]`. */
  readonly dimensions: readonly DimensionPowerPair[];
  /** String representation. */
  toString(): string;
}

/** Custom physical quantity descriptor (Wolfram `IndependentPhysicalQuantity`). */
export interface IndependentPhysicalQuantityValue {
  /** Brand tag for {@link isIndependentPhysicalQuantity}. */
  readonly isIndependentPhysicalQuantity: true;
  /** Physical quantity name (e.g. `'Currency'`, `'Population'`). */
  readonly name: string;
  /** Canonical unit symbol for this physical quantity. */
  readonly canonicalUnit: string;
  /** Dimensional decomposition as `[dimensionName, exponent]` pairs. */
  readonly dimensions: readonly DimensionPowerPair[];
  /** String representation. */
  toString(): string;
}

/** Named symbolic physical variable (Wolfram `QuantityVariable`). */
export interface QuantityVariableValue {
  /** Brand tag for {@link isQuantityVariable}. */
  readonly isQuantityVariable: true;
  /** Variable identifier (e.g. `'v'`, `'F'`, `'m'`). */
  readonly identifier: string;
  /** Physical quantity name (e.g. `'Speed'`, `'Force'`). */
  readonly physicalQuantity: string;
  /** Canonical SI unit string (e.g. `'m / s'`, `'N'`). */
  readonly canonicalUnit: string;
  /** Dimensional decomposition as `[dimensionName, exponent]` pairs. */
  readonly dimensions: readonly DimensionPowerPair[];
  /** String representation. */
  toString(): string;
}

/**
 * Type guard for {@link IndependentUnitDimensionValue}.
 *
 * @param value - Candidate value
 * @returns `true` if `value` was created by {@link IndependentUnitDimension}
 */
export function isIndependentUnitDimension(value: unknown): value is IndependentUnitDimensionValue {
  return (
    value !== null &&
    typeof value === 'object' &&
    'isIndependentUnitDimension' in value &&
    (value as { isIndependentUnitDimension?: unknown }).isIndependentUnitDimension === true
  );
}

/**
 * Type guard for {@link IndependentPhysicalQuantityValue}.
 *
 * @param value - Candidate value
 * @returns `true` if `value` was created by {@link IndependentPhysicalQuantity}
 */
export function isIndependentPhysicalQuantity(
  value: unknown
): value is IndependentPhysicalQuantityValue {
  return (
    value !== null &&
    typeof value === 'object' &&
    'isIndependentPhysicalQuantity' in value &&
    (value as { isIndependentPhysicalQuantity?: unknown }).isIndependentPhysicalQuantity === true
  );
}

/**
 * Type guard for {@link QuantityVariableValue}.
 *
 * @param value - Candidate value
 * @returns `true` if `value` was created by {@link QuantityVariable}
 */
export function isQuantityVariable(value: unknown): value is QuantityVariableValue {
  return (
    value !== null &&
    typeof value === 'object' &&
    'isQuantityVariable' in value &&
    (value as { isQuantityVariable?: unknown }).isQuantityVariable === true
  );
}

const CUSTOM_PHYSICAL_QUANTITIES = /* #__PURE__ */ new Map<
  string,
  IndependentPhysicalQuantityValue
>();

/**
 * Define a custom independent base dimension (Wolfram `IndependentUnitDimension`).
 *
 * @param name - Non-empty dimension name (e.g. `'MoneyUnit'`, `'WidgetUnit'`)
 * @returns Frozen {@link IndependentUnitDimensionValue}
 * @throws TypeError if `name` is not a string
 * @throws RangeError if `name` is empty
 */
export function IndependentUnitDimension(name: string): IndependentUnitDimensionValue {
  if (typeof name !== 'string') {
    throw new TypeError('IndependentUnitDimension: name must be a string');
  }
  const trimmed = name.trim();
  if (trimmed.length === 0) {
    throw new RangeError('IndependentUnitDimension: name must not be empty');
  }
  const dimensions: readonly DimensionPowerPair[] = Object.freeze([
    Object.freeze([trimmed, 1] as const),
  ]);
  return Object.freeze({
    isIndependentUnitDimension: true as const,
    name: trimmed,
    dimensions,
    toString(): string {
      return `IndependentUnitDimension("${trimmed}")`;
    },
  });
}

/**
 * Define a custom physical quantity backed by an independent or composite
 * dimension (Wolfram `IndependentPhysicalQuantity`). Automatically registered
 * for lookup by {@link QuantityVariable}.
 *
 * @param name - Non-empty physical quantity name
 * @param dimension - Optional independent dimension, unit string, or dimension power pairs
 * @param canonicalUnit - Optional display unit string (defaults to `name`)
 * @returns Frozen {@link IndependentPhysicalQuantityValue}
 * @throws TypeError on invalid argument types
 * @throws RangeError if `name` is empty
 */
export function IndependentPhysicalQuantity(
  name: string,
  dimension?: IndependentUnitDimensionValue | string | readonly DimensionPowerPair[],
  canonicalUnit?: string
): IndependentPhysicalQuantityValue {
  if (typeof name !== 'string') {
    throw new TypeError('IndependentPhysicalQuantity: name must be a string');
  }
  const trimmed = name.trim();
  if (trimmed.length === 0) {
    throw new RangeError('IndependentPhysicalQuantity: name must not be empty');
  }

  let dims: readonly DimensionPowerPair[];
  let unitText = canonicalUnit ?? trimmed;

  if (dimension === undefined) {
    dims = Object.freeze([Object.freeze([`${trimmed}Unit`, 1] as const)]);
  } else if (isIndependentUnitDimension(dimension)) {
    dims = dimension.dimensions;
  } else if (typeof dimension === 'string') {
    const parsed = Unit.parse(dimension);
    dims = dimensionsToWolframPairs(toSiDimensions(parsed.dimensions));
    if (canonicalUnit === undefined) unitText = parsed.formatUnits();
  } else if (Array.isArray(dimension)) {
    dims = Object.freeze(
      dimension.map((pair) => {
        if (
          !Array.isArray(pair) ||
          pair.length !== 2 ||
          typeof pair[0] !== 'string' ||
          typeof pair[1] !== 'number'
        ) {
          throw new TypeError(
            'IndependentPhysicalQuantity: dimension pairs must be [string, number]'
          );
        }
        return Object.freeze([pair[0], pair[1]] as const);
      })
    );
  } else {
    throw new TypeError(
      'IndependentPhysicalQuantity: dimension must be an IndependentUnitDimension, unit string, or [string, number][]'
    );
  }

  const pq: IndependentPhysicalQuantityValue = Object.freeze({
    isIndependentPhysicalQuantity: true as const,
    name: trimmed,
    canonicalUnit: unitText,
    dimensions: dims,
    toString(): string {
      return `IndependentPhysicalQuantity("${trimmed}")`;
    },
  });
  CUSTOM_PHYSICAL_QUANTITIES.set(trimmed.toLowerCase(), pq);
  return pq;
}

const WOLFRAM_SI_DIM_NAMES: ReadonlyArray<readonly [keyof Dimensions, string]> = [
  ['length', 'LengthUnit'],
  ['mass', 'MassUnit'],
  ['time', 'TimeUnit'],
  ['current', 'ElectricCurrentUnit'],
  ['temperature', 'TemperatureUnit'],
  ['amount', 'AmountUnit'],
  ['luminosity', 'LuminousIntensityUnit'],
];

function dimensionsToWolframPairs(d: Dimensions): readonly DimensionPowerPair[] {
  const out: DimensionPowerPair[] = [];
  for (const [key, wolframName] of WOLFRAM_SI_DIM_NAMES) {
    const exp = d[key];
    if (Math.abs(exp) > 1e-12) {
      out.push(Object.freeze([wolframName, exp] as const));
    }
  }
  return Object.freeze(out);
}

interface PhysicalQuantityEntry {
  readonly canonicalName: string;
  readonly canonicalUnit: string;
  readonly dimensions: readonly DimensionPowerPair[];
}

const PHYSICAL_QUANTITY_CATALOG: Readonly<Record<string, PhysicalQuantityEntry>> =
  /* #__PURE__ */ (() => {
    const specs: ReadonlyArray<
      readonly [string, string, readonly DimensionPowerPair[], (readonly string[])?]
    > = [
      [
        'Length',
        'm',
        [['LengthUnit', 1]],
        ['Distance', 'Displacement', 'Radius', 'Height', 'Width', 'Wavelength'],
      ],
      ['Mass', 'kg', [['MassUnit', 1]]],
      ['Time', 's', [['TimeUnit', 1]], ['Duration', 'Period']],
      ['ElectricCurrent', 'A', [['ElectricCurrentUnit', 1]], ['Current']],
      ['Temperature', 'K', [['TemperatureUnit', 1]], ['ThermodynamicTemperature']],
      ['AmountOfSubstance', 'mol', [['AmountUnit', 1]], ['Amount']],
      ['LuminousIntensity', 'cd', [['LuminousIntensityUnit', 1]]],
      [
        'Speed',
        'm / s',
        [
          ['LengthUnit', 1],
          ['TimeUnit', -1],
        ],
        ['Velocity'],
      ],
      [
        'Acceleration',
        'm / s^2',
        [
          ['LengthUnit', 1],
          ['TimeUnit', -2],
        ],
      ],
      [
        'Force',
        'N',
        [
          ['LengthUnit', 1],
          ['MassUnit', 1],
          ['TimeUnit', -2],
        ],
        ['Weight'],
      ],
      [
        'Energy',
        'J',
        [
          ['LengthUnit', 2],
          ['MassUnit', 1],
          ['TimeUnit', -2],
        ],
        ['Work', 'Heat'],
      ],
      [
        'Power',
        'W',
        [
          ['LengthUnit', 2],
          ['MassUnit', 1],
          ['TimeUnit', -3],
        ],
      ],
      [
        'Pressure',
        'Pa',
        [
          ['LengthUnit', -1],
          ['MassUnit', 1],
          ['TimeUnit', -2],
        ],
        ['Stress'],
      ],
      ['Frequency', 'Hz', [['TimeUnit', -1]]],
      ['AngularVelocity', 'rad / s', [['TimeUnit', -1]], ['AngularFrequency']],
      ['Area', 'm^2', [['LengthUnit', 2]], ['SurfaceArea']],
      ['Volume', 'm^3', [['LengthUnit', 3]]],
      [
        'MassDensity',
        'kg / m^3',
        [
          ['LengthUnit', -3],
          ['MassUnit', 1],
        ],
        ['Density'],
      ],
      [
        'Momentum',
        'kg m / s',
        [
          ['LengthUnit', 1],
          ['MassUnit', 1],
          ['TimeUnit', -1],
        ],
        ['Impulse'],
      ],
      [
        'Torque',
        'N m',
        [
          ['LengthUnit', 2],
          ['MassUnit', 1],
          ['TimeUnit', -2],
        ],
      ],
      [
        'ElectricCharge',
        'C',
        [
          ['ElectricCurrentUnit', 1],
          ['TimeUnit', 1],
        ],
        ['Charge'],
      ],
      [
        'ElectricPotential',
        'V',
        [
          ['LengthUnit', 2],
          ['MassUnit', 1],
          ['TimeUnit', -3],
          ['ElectricCurrentUnit', -1],
        ],
        ['Voltage'],
      ],
      [
        'ElectricResistance',
        'ohm',
        [
          ['LengthUnit', 2],
          ['MassUnit', 1],
          ['TimeUnit', -3],
          ['ElectricCurrentUnit', -2],
        ],
        ['Resistance'],
      ],
      [
        'ElectricCapacitance',
        'F',
        [
          ['LengthUnit', -2],
          ['MassUnit', -1],
          ['TimeUnit', 4],
          ['ElectricCurrentUnit', 2],
        ],
        ['Capacitance'],
      ],
      [
        'ElectricInductance',
        'H',
        [
          ['LengthUnit', 2],
          ['MassUnit', 1],
          ['TimeUnit', -2],
          ['ElectricCurrentUnit', -2],
        ],
        ['Inductance'],
      ],
      [
        'ElectricConductance',
        'S',
        [
          ['LengthUnit', -2],
          ['MassUnit', -1],
          ['TimeUnit', 3],
          ['ElectricCurrentUnit', 2],
        ],
        ['Conductance'],
      ],
      [
        'MagneticFlux',
        'Wb',
        [
          ['LengthUnit', 2],
          ['MassUnit', 1],
          ['TimeUnit', -2],
          ['ElectricCurrentUnit', -1],
        ],
      ],
      [
        'MagneticFluxDensity',
        'T',
        [
          ['MassUnit', 1],
          ['TimeUnit', -2],
          ['ElectricCurrentUnit', -1],
        ],
        ['MagneticField'],
      ],
      [
        'DynamicViscosity',
        'Pa s',
        [
          ['LengthUnit', -1],
          ['MassUnit', 1],
          ['TimeUnit', -1],
        ],
        ['Viscosity'],
      ],
      [
        'KinematicViscosity',
        'm^2 / s',
        [
          ['LengthUnit', 2],
          ['TimeUnit', -1],
        ],
        ['ThermalDiffusivity'],
      ],
      [
        'SpecificHeatCapacity',
        'J / (kg K)',
        [
          ['LengthUnit', 2],
          ['TimeUnit', -2],
          ['TemperatureUnit', -1],
        ],
      ],
      [
        'ThermalConductivity',
        'W / (m K)',
        [
          ['LengthUnit', 1],
          ['MassUnit', 1],
          ['TimeUnit', -3],
          ['TemperatureUnit', -1],
        ],
      ],
      [
        'Entropy',
        'J / K',
        [
          ['LengthUnit', 2],
          ['MassUnit', 1],
          ['TimeUnit', -2],
          ['TemperatureUnit', -1],
        ],
        ['HeatCapacity'],
      ],
      [
        'MolarMass',
        'kg / mol',
        [
          ['MassUnit', 1],
          ['AmountUnit', -1],
        ],
      ],
      [
        'Concentration',
        'mol / m^3',
        [
          ['LengthUnit', -3],
          ['AmountUnit', 1],
        ],
        ['MolarConcentration'],
      ],
      ['Angle', 'rad', []],
      ['SolidAngle', 'sr', []],
      ['LuminousFlux', 'lm', [['LuminousIntensityUnit', 1]]],
      [
        'Illuminance',
        'lx',
        [
          ['LengthUnit', -2],
          ['LuminousIntensityUnit', 1],
        ],
      ],
      [
        'Action',
        'J s',
        [
          ['LengthUnit', 2],
          ['MassUnit', 1],
          ['TimeUnit', -1],
        ],
        ['AngularMomentum'],
      ],
      [
        'SurfaceTension',
        'N / m',
        [
          ['MassUnit', 1],
          ['TimeUnit', -2],
        ],
      ],
      ['WaveNumber', 'm^-1', [['LengthUnit', -1]]],
      [
        'ElectricField',
        'V / m',
        [
          ['LengthUnit', 1],
          ['MassUnit', 1],
          ['TimeUnit', -3],
          ['ElectricCurrentUnit', -1],
        ],
      ],
      [
        'RadiationDose',
        'Gy',
        [
          ['LengthUnit', 2],
          ['TimeUnit', -2],
        ],
      ],
      [
        'CatalyticActivity',
        'kat',
        [
          ['AmountUnit', 1],
          ['TimeUnit', -1],
        ],
      ],
      ['Information', 'bits', [['InformationUnit', 1]]],
      ['Money', 'USD', [['MoneyUnit', 1]], ['Currency']],
      ['Dimensionless', '', []],
    ];
    const map: Record<string, PhysicalQuantityEntry> = {};
    for (const [canonicalName, canonicalUnit, dims, aliases] of specs) {
      const frozenDims = Object.freeze(dims.map((p) => Object.freeze([p[0], p[1]] as const)));
      const entry: PhysicalQuantityEntry = Object.freeze({
        canonicalName,
        canonicalUnit,
        dimensions: frozenDims,
      });
      map[canonicalName.toLowerCase()] = entry;
      if (aliases) {
        for (const alias of aliases) {
          map[alias.toLowerCase()] = entry;
        }
      }
    }
    return Object.freeze(map);
  })();

/**
 * Construct a symbolic physical variable (Wolfram `QuantityVariable`).
 *
 * @param identifier - Variable symbol name (e.g. `'v'`, `'F'`, `'rho'`)
 * @param physicalQuantity - Physical quantity name (e.g. `'Speed'`, `'Force'`), an {@link IndependentPhysicalQuantityValue}, or a unit string (e.g. `'m/s^2'`)
 * @returns Frozen {@link QuantityVariableValue}
 * @throws TypeError on non-string identifier or invalid quantity spec
 * @throws RangeError if identifier is empty or physicalQuantity is unrecognized
 */
export function QuantityVariable(
  identifier: string,
  physicalQuantity: string | IndependentPhysicalQuantityValue
): QuantityVariableValue {
  if (typeof identifier !== 'string') {
    throw new TypeError('QuantityVariable: identifier must be a string');
  }
  const trimmedId = identifier.trim();
  if (trimmedId.length === 0) {
    throw new RangeError('QuantityVariable: identifier must not be empty');
  }

  if (isIndependentPhysicalQuantity(physicalQuantity)) {
    return Object.freeze({
      isQuantityVariable: true as const,
      identifier: trimmedId,
      physicalQuantity: physicalQuantity.name,
      canonicalUnit: physicalQuantity.canonicalUnit,
      dimensions: physicalQuantity.dimensions,
      toString(): string {
        return `QuantityVariable("${trimmedId}", "${physicalQuantity.name}")`;
      },
    });
  }

  if (typeof physicalQuantity !== 'string') {
    throw new TypeError(
      'QuantityVariable: physicalQuantity must be a string or IndependentPhysicalQuantity'
    );
  }
  const trimmedPQ = physicalQuantity.trim();
  const key = trimmedPQ.toLowerCase().replace(/[\s_-]+/g, '');
  const custom = CUSTOM_PHYSICAL_QUANTITIES.get(trimmedPQ.toLowerCase());
  if (custom !== undefined) {
    return Object.freeze({
      isQuantityVariable: true as const,
      identifier: trimmedId,
      physicalQuantity: custom.name,
      canonicalUnit: custom.canonicalUnit,
      dimensions: custom.dimensions,
      toString(): string {
        return `QuantityVariable("${trimmedId}", "${custom.name}")`;
      },
    });
  }

  const catalogEntry =
    PHYSICAL_QUANTITY_CATALOG[trimmedPQ.toLowerCase()] ?? PHYSICAL_QUANTITY_CATALOG[key];
  if (catalogEntry !== undefined) {
    return Object.freeze({
      isQuantityVariable: true as const,
      identifier: trimmedId,
      physicalQuantity: catalogEntry.canonicalName,
      canonicalUnit: catalogEntry.canonicalUnit,
      dimensions: catalogEntry.dimensions,
      toString(): string {
        return `QuantityVariable("${trimmedId}", "${catalogEntry.canonicalName}")`;
      },
    });
  }

  // Fall back to interpreting physicalQuantity as a unit string (e.g. 'kg / (m s)')
  try {
    const parsed = Unit.parse(trimmedPQ);
    const si = parsed.toSI();
    const dims = dimensionsToWolframPairs(toSiDimensions(parsed.dimensions));
    const canonicalUnit = si.formatUnits();
    return Object.freeze({
      isQuantityVariable: true as const,
      identifier: trimmedId,
      physicalQuantity: trimmedPQ,
      canonicalUnit,
      dimensions: dims,
      toString(): string {
        return `QuantityVariable("${trimmedId}", "${trimmedPQ}")`;
      },
    });
  } catch {
    throw new RangeError(
      `QuantityVariable: unknown physical quantity or unit "${physicalQuantity}"`
    );
  }
}

function requireQuantityVariable(qv: QuantityVariableValue, caller: string): QuantityVariableValue {
  if (!isQuantityVariable(qv)) {
    throw new TypeError(`${caller}: expected a QuantityVariable`);
  }
  return qv;
}

/**
 * Return the canonical SI unit string of a {@link QuantityVariableValue}
 * (Wolfram `QuantityVariableCanonicalUnit`).
 *
 * @param qv - Quantity variable
 * @returns Canonical unit string (e.g. `'m / s'`)
 */
export function QuantityVariableCanonicalUnit(qv: QuantityVariableValue): string {
  return requireQuantityVariable(qv, 'QuantityVariableCanonicalUnit').canonicalUnit;
}

/**
 * Return the physical dimensions of a {@link QuantityVariableValue} as
 * `[dimensionName, exponent]` pairs (Wolfram `QuantityVariableDimensions`).
 *
 * @param qv - Quantity variable
 * @returns Readonly array of `[dimensionName, exponent]` pairs
 */
export function QuantityVariableDimensions(
  qv: QuantityVariableValue
): readonly DimensionPowerPair[] {
  return requireQuantityVariable(qv, 'QuantityVariableDimensions').dimensions;
}

/**
 * Return the symbolic identifier of a {@link QuantityVariableValue}
 * (Wolfram `QuantityVariableIdentifier`).
 *
 * @param qv - Quantity variable
 * @returns Variable identifier string
 */
export function QuantityVariableIdentifier(qv: QuantityVariableValue): string {
  return requireQuantityVariable(qv, 'QuantityVariableIdentifier').identifier;
}

/**
 * Return the physical quantity name of a {@link QuantityVariableValue}
 * (Wolfram `QuantityVariablePhysicalQuantity`).
 *
 * @param qv - Quantity variable
 * @returns Physical quantity name string
 */
export function QuantityVariablePhysicalQuantity(qv: QuantityVariableValue): string {
  return requireQuantityVariable(qv, 'QuantityVariablePhysicalQuantity').physicalQuantity;
}

// =============================================================================
// TargetUnits
// =============================================================================

/** Target-unit specification object (Wolfram `TargetUnits`). */
export interface TargetUnitsSpec {
  /** Brand tag. */
  readonly isTargetUnits: true;
  /** Original specification string. */
  readonly spec: string;
  /** Whether the specification names a unit system or a concrete unit. */
  readonly kind: 'system' | 'unit';
  /** Convert a `Unit`, unit string, or `QuantityArray` according to this spec. */
  convert(value: UnitInstance | string): UnitInstance;
  convert(value: QuantityArrayValue): QuantityArrayValue;
  convert(value: UnitInstance | string | QuantityArrayValue): UnitInstance | QuantityArrayValue;
}

const TARGET_SYSTEM_NAMES = /* #__PURE__ */ new Set([
  'si',
  'metric',
  'cgs',
  'us',
  'uscs',
  'imperial',
  'mks',
]);

/**
 * Create a {@link TargetUnitsSpec} option or immediately apply it to convert a
 * quantity to a target unit or unit system (Wolfram `TargetUnits`).
 *
 * @param spec - Target unit string (e.g. `'km/h'`) or unit-system name (`'SI'`, `'CGS'`, `'USCS'`, `'Imperial'`, `'MKS'`, `'Metric'`)
 * @param value - Optional quantity to convert immediately
 * @returns A {@link TargetUnitsSpec} when `value` is omitted, or the converted quantity
 */
export function TargetUnits(spec: string | UnitInstance): TargetUnitsSpec;
export function TargetUnits(
  spec: string | UnitInstance,
  value: UnitInstance | string
): UnitInstance;
export function TargetUnits(
  spec: string | UnitInstance,
  value: QuantityArrayValue
): QuantityArrayValue;
export function TargetUnits(
  spec: string | UnitInstance,
  value?: UnitInstance | string | QuantityArrayValue
): TargetUnitsSpec | UnitInstance | QuantityArrayValue {
  const rawSpec = isUnitInstance(spec)
    ? spec.formatUnits()
    : typeof spec === 'string'
      ? spec.trim()
      : null;
  if (rawSpec === null || rawSpec === '') {
    throw new TypeError('TargetUnits: spec must be a non-empty string or Unit');
  }
  const specStr: string = rawSpec;
  const lower = specStr.toLowerCase();
  const isSystem = TARGET_SYSTEM_NAMES.has(lower) || Object.hasOwn(Unit.UNIT_SYSTEMS, specStr);

  // Validate non-system specs immediately
  if (!isSystem) {
    Unit.parse(specStr);
  }

  function convert(v: UnitInstance | string): UnitInstance;
  function convert(v: QuantityArrayValue): QuantityArrayValue;
  function convert(
    v: UnitInstance | string | QuantityArrayValue
  ): UnitInstance | QuantityArrayValue;
  function convert(
    v: UnitInstance | string | QuantityArrayValue
  ): UnitInstance | QuantityArrayValue {
    if (isQuantityArray(v)) {
      if (isSystem) {
        const sample = new Unit(1, v.unit);
        const targetUnit = toUnitSystem(sample, specStr).formatUnits();
        return v.to(targetUnit);
      }
      return v.to(specStr);
    }
    const u = isUnitInstance(v) ? v : typeof v === 'string' ? Unit.parse(v) : null;
    if (u === null) {
      throw new TypeError(
        'TargetUnits.convert: value must be a Unit, unit string, or QuantityArray'
      );
    }
    return isSystem ? toUnitSystem(u, specStr) : u.to(specStr);
  }

  const descriptor: TargetUnitsSpec = Object.freeze({
    isTargetUnits: true as const,
    spec: specStr,
    kind: isSystem ? ('system' as const) : ('unit' as const),
    convert,
  });

  if (value !== undefined) {
    return convert(value);
  }
  return descriptor;
}

// =============================================================================
// NondimensionalizationTransform (Buckingham pi theorem via exact Q-RREF)
// =============================================================================

/** Input variable descriptor for {@link NondimensionalizationTransform}. */
export type NondimensionalVariableInput =
  | QuantityVariableValue
  | {
      /** Variable symbol name. */
      readonly name: string;
      /** Unit string (e.g. `'kg / m^3'`), or omit when `dimensions` is supplied. */
      readonly unit?: string;
      /** Explicit `[dimensionName, exponent]` pairs. */
      readonly dimensions?: readonly DimensionPowerPair[];
    };

/** Options for {@link NondimensionalizationTransform}. */
export interface NondimensionalizationOptions {
  /** Preferred repeating (characteristic-scale) variable names. */
  readonly repeating?: readonly string[];
  /** Optional equation strings to rewrite in terms of dimensionless variables. */
  readonly equations?: readonly string[];
}

/** One dimensionless Buckingham pi group. */
export interface DimensionlessGroup {
  /** Group label (e.g. `'Pi_1'`). */
  readonly name: string;
  /** Exact exponents keyed by variable name. */
  readonly exponents: Readonly<Record<string, number>>;
  /** Human-readable symbolic expression (e.g. `'(rho * v * L) / mu'`). */
  readonly expression: string;
}

/** Result of {@link NondimensionalizationTransform}. */
export interface NondimensionalizationResult {
  /** Independent fundamental dimensions present in the system. */
  readonly dimensions: readonly string[];
  /** Rank of the dimension matrix (number of independent repeating variables). */
  readonly rank: number;
  /** Repeating (characteristic basis) variable names. */
  readonly repeatingVariables: readonly string[];
  /** Free (non-repeating) variable names. */
  readonly freeVariables: readonly string[];
  /** Independent dimensionless Buckingham pi groups. */
  readonly piGroups: readonly DimensionlessGroup[];
  /** Characteristic scale expression for each variable. */
  readonly characteristicScales: Readonly<Record<string, string>>;
  /** Dimensionless substitution rules `var -> var_star * scale`. */
  readonly substitutionRules: Readonly<Record<string, string>>;
  /** Transformed equations when `options.equations` was supplied. */
  readonly transformedEquations: readonly string[];
}

/** Exact rational `[numerator, denominator]` with `denominator > 0n`. */
type Rat = readonly [bigint, bigint];

function rat(n: bigint, d = 1n): Rat {
  if (d === 0n) throw new RangeError('Division by zero in rational arithmetic');
  if (n === 0n) return [0n, 1n];
  const sign = d < 0n ? -1n : 1n;
  const an = n < 0n ? -n : n;
  const ad = d < 0n ? -d : d;
  const g = gcdBigInt(an, ad);
  return [(sign * n) / g, ad / g];
}

function ratFromNumber(x: number): Rat {
  if (Number.isInteger(x)) return [BigInt(x), 1n];
  const text = String(x);
  const dot = text.indexOf('.');
  if (dot >= 0 && !text.includes('e') && !text.includes('E')) {
    const fracDigits = text.length - dot - 1;
    const denom = 10n ** BigInt(fracDigits);
    const numer = BigInt(text.replace('.', ''));
    return rat(numer, denom);
  }
  const scale = 1_000_000n;
  return rat(BigInt(Math.round(x * 1_000_000)), scale);
}

const ratSub = (a: Rat, b: Rat): Rat => rat(a[0] * b[1] - b[0] * a[1], a[1] * b[1]);
const ratMul = (a: Rat, b: Rat): Rat => rat(a[0] * b[0], a[1] * b[1]);
const ratDiv = (a: Rat, b: Rat): Rat => rat(a[0] * b[1], a[1] * b[0]);
const ratNeg = (a: Rat): Rat => [-a[0], a[1]];
const lcmBigInt = (a: bigint, b: bigint): bigint =>
  a === 0n || b === 0n ? 0n : (a / gcdBigInt(a, b)) * b;

function formatMonomial(exponents: Readonly<Record<string, number>>): string {
  const numTerms: string[] = [];
  const denTerms: string[] = [];
  for (const [name, exp] of Object.entries(exponents)) {
    if (Math.abs(exp) < 1e-12) continue;
    const absExp = Math.abs(exp);
    const term = Math.abs(absExp - 1) < 1e-12 ? name : `${name}^${absExp}`;
    if (exp > 0) numTerms.push(term);
    else denTerms.push(term);
  }
  const numStr = numTerms.length === 0 ? '1' : numTerms.join(' * ');
  if (denTerms.length === 0) return numStr;
  const denStr = denTerms.length === 1 ? denTerms[0]! : `(${denTerms.join(' * ')})`;
  return numTerms.length > 1 ? `(${numStr}) / ${denStr}` : `${numStr} / ${denStr}`;
}

function replaceIdentifiers(expr: string, map: Readonly<Record<string, string>>): string {
  return expr.replace(/\b[A-Za-z_][A-Za-z0-9_]*\b/g, (token) =>
    Object.hasOwn(map, token) ? `(${map[token]!})` : token
  );
}

/**
 * Perform Buckingham $\pi$ dimensional analysis and nondimensionalization
 * (Wolfram `NondimensionalizationTransform`).
 *
 * Computes the exact rational nullspace of the dimension matrix to extract a
 * maximal set of independent dimensionless $\Pi$ groups, characteristic scales,
 * and dimensionless substitution rules.
 *
 * @param variables - Physical variables (`QuantityVariable`s or `{ name, unit | dimensions }`)
 * @param options - Optional preferred `repeating` basis variables and `equations` to transform
 * @returns Frozen {@link NondimensionalizationResult}
 * @throws TypeError on invalid input types
 * @throws RangeError on empty/duplicate variables or invalid repeating specification
 */
export function NondimensionalizationTransform(
  variables: readonly NondimensionalVariableInput[],
  options?: NondimensionalizationOptions
): NondimensionalizationResult {
  if (!Array.isArray(variables)) {
    throw new TypeError('NondimensionalizationTransform: variables must be an array');
  }
  if (variables.length === 0) {
    throw new RangeError('NondimensionalizationTransform: variables must not be empty');
  }

  interface NormalizedVar {
    readonly name: string;
    readonly dims: ReadonlyMap<string, number>;
  }

  const normalized: NormalizedVar[] = [];
  const seenNames = new Set<string>();
  const dimOrder: string[] = [];
  const dimIndex = new Map<string, number>();

  for (const item of variables) {
    let varName: string;
    let pairs: readonly DimensionPowerPair[];
    if (isQuantityVariable(item)) {
      varName = item.identifier;
      pairs = item.dimensions;
    } else if (item !== null && typeof item === 'object' && typeof item.name === 'string') {
      varName = item.name.trim();
      if (item.dimensions !== undefined) {
        pairs = item.dimensions;
      } else if (item.unit !== undefined) {
        const parsed = Unit.parse(item.unit);
        pairs = dimensionsToWolframPairs(toSiDimensions(parsed.dimensions));
      } else {
        pairs = [];
      }
    } else {
      throw new TypeError(
        'NondimensionalizationTransform: each variable must be a QuantityVariable or { name, unit | dimensions }'
      );
    }
    if (varName.length === 0) {
      throw new RangeError('NondimensionalizationTransform: variable name must not be empty');
    }
    if (seenNames.has(varName)) {
      throw new RangeError(`NondimensionalizationTransform: duplicate variable "${varName}"`);
    }
    seenNames.add(varName);
    const map = new Map<string, number>();
    for (const [dName, exp] of pairs) {
      if (Math.abs(exp) <= 1e-12) continue;
      map.set(dName, (map.get(dName) ?? 0) + exp);
      if (!dimIndex.has(dName)) {
        dimIndex.set(dName, dimOrder.length);
        dimOrder.push(dName);
      }
    }
    normalized.push({ name: varName, dims: map });
  }

  // Reorder columns so preferred repeating variables come first (if specified)
  let ordered = normalized;
  if (options?.repeating !== undefined) {
    const repSet = new Set(options.repeating);
    for (const rName of options.repeating) {
      if (!seenNames.has(rName)) {
        throw new RangeError(
          `NondimensionalizationTransform: repeating variable "${rName}" is not in variables list`
        );
      }
    }
    ordered = [
      ...options.repeating.map((rName) => normalized.find((v) => v.name === rName)!),
      ...normalized.filter((v) => !repSet.has(v.name)),
    ];
  }

  const m = dimOrder.length;
  const n = ordered.length;
  const matrix: Rat[][] = Array.from({ length: m }, (_, row) =>
    Array.from({ length: n }, (_, col) => {
      const exp = ordered[col]!.dims.get(dimOrder[row]!) ?? 0;
      return ratFromNumber(exp);
    })
  );

  // Exact Gauss-Jordan RREF over Q
  const pivotCols: number[] = [];
  let pivotRow = 0;
  for (let col = 0; col < n && pivotRow < m; col++) {
    let found = -1;
    for (let r = pivotRow; r < m; r++) {
      if (matrix[r]![col]![0] !== 0n) {
        found = r;
        break;
      }
    }
    if (found < 0) continue;
    if (found !== pivotRow) {
      const tmp = matrix[pivotRow]!;
      matrix[pivotRow] = matrix[found]!;
      matrix[found] = tmp;
    }
    const pv = matrix[pivotRow]![col]!;
    for (let c = col; c < n; c++) {
      matrix[pivotRow]![c] = ratDiv(matrix[pivotRow]![c]!, pv);
    }
    for (let r = 0; r < m; r++) {
      if (r === pivotRow) continue;
      const factor = matrix[r]![col]!;
      if (factor[0] === 0n) continue;
      for (let c = col; c < n; c++) {
        matrix[r]![c] = ratSub(matrix[r]![c]!, ratMul(factor, matrix[pivotRow]![c]!));
      }
    }
    pivotCols.push(col);
    pivotRow++;
  }

  const pivotSet = new Set(pivotCols);
  const freeCols: number[] = [];
  for (let c = 0; c < n; c++) {
    if (!pivotSet.has(c)) freeCols.push(c);
  }

  const repeatingVariables = pivotCols.map((c) => ordered[c]!.name);
  const freeVariables = freeCols.map((c) => ordered[c]!.name);

  const piGroups: DimensionlessGroup[] = [];
  const characteristicScales: Record<string, string> = {};
  const substitutionRules: Record<string, string> = {};

  for (const rep of repeatingVariables) {
    characteristicScales[rep] = rep;
    substitutionRules[rep] = `${rep}_star * ${rep}`;
  }

  for (let idx = 0; idx < freeCols.length; idx++) {
    const freeCol = freeCols[idx]!;
    const vec: Rat[] = Array.from({ length: n }, () => [0n, 1n] as const);
    vec[freeCol] = [1n, 1n];
    for (let r = 0; r < pivotCols.length; r++) {
      const pCol = pivotCols[r]!;
      vec[pCol] = ratNeg(matrix[r]![freeCol]!);
    }
    // Scale by LCM of denominators for clean integer exponents
    let commonDen = 1n;
    for (const entry of vec) {
      commonDen = lcmBigInt(commonDen, entry[1]);
    }
    const exponents: Record<string, number> = {};
    for (let c = 0; c < n; c++) {
      const scaled = ratMul(vec[c]!, [commonDen, 1n]);
      const val = Number(scaled[0]) / Number(scaled[1]);
      if (Math.abs(val) > 1e-12) {
        exponents[ordered[c]!.name] = val;
      }
    }
    piGroups.push(
      Object.freeze({
        name: `Pi_${idx + 1}`,
        exponents: Object.freeze(exponents),
        expression: formatMonomial(exponents),
      })
    );

    // Characteristic scale of the free variable: product of repeating variables^(+matrix[r][freeCol])
    const scaleExps: Record<string, number> = {};
    for (let r = 0; r < pivotCols.length; r++) {
      const entry = matrix[r]![freeCol]!;
      const val = Number(entry[0]) / Number(entry[1]);
      if (Math.abs(val) > 1e-12) {
        scaleExps[ordered[pivotCols[r]!]!.name] = val;
      }
    }
    const freeName = ordered[freeCol]!.name;
    const scaleExpr = formatMonomial(scaleExps);
    characteristicScales[freeName] = scaleExpr;
    substitutionRules[freeName] =
      scaleExpr === '1' ? `${freeName}_star` : `${freeName}_star * ${scaleExpr}`;
  }

  const transformedEquations = (options?.equations ?? []).map((eq) =>
    replaceIdentifiers(eq, substitutionRules)
  );

  return Object.freeze({
    dimensions: Object.freeze(dimOrder),
    rank: pivotCols.length,
    repeatingVariables: Object.freeze(repeatingVariables),
    freeVariables: Object.freeze(freeVariables),
    piGroups: Object.freeze(piGroups),
    characteristicScales: Object.freeze(characteristicScales),
    substitutionRules: Object.freeze(substitutionRules),
    transformedEquations: Object.freeze(transformedEquations),
  });
}

// =============================================================================
// Around, AroundReplace, MeanAround
// =============================================================================

export type { AroundValue } from './around-value.js';

/**
 * Type guard for {@link AroundValue}.
 *
 * @param value - Candidate value
 * @returns `true` if `value` was created by {@link Around}
 */
export function isAround(value: unknown): value is AroundValue {
  return (
    value !== null &&
    typeof value === 'object' &&
    'isAround' in value &&
    (value as { isAround?: unknown }).isAround === true
  );
}

/**
 * Construct an uncertain value `x ± dx` or asymmetric `x (+dxPlus / -dxMinus)`
 * (Wolfram `Around`). Supports both plain numbers and `Unit` quantities.
 *
 * @param val - Nominal number or `Unit`
 * @param unc - Non-negative uncertainty number, `[minus, plus]` pair, or compatible `Unit`
 * @returns Frozen {@link AroundValue}
 * @throws TypeError on invalid value or uncertainty types
 * @throws RangeError if any uncertainty component is negative
 */
export function Around(val: number, unc: number | readonly [number, number]): AroundValue<number>;
export function Around(
  val: UnitInstance,
  unc: number | readonly [number, number] | UnitInstance
): AroundValue<UnitInstance>;
export function Around(
  val: number | UnitInstance,
  unc: number | readonly [number, number] | UnitInstance
): AroundValue {
  const unitMode = isUnit(val);
  if (!unitMode && typeof val !== 'number') {
    throw new TypeError('Around: value must be a number or Unit');
  }
  const unitStr = unitMode ? val.formatUnits() : '';
  const nominalNum = unitMode
    ? (() => {
        const n = val.toNumeric();
        return typeof n === 'number' ? n : Number(n);
      })()
    : val;

  let minus: number;
  let plus: number;
  if (typeof unc === 'number') {
    minus = unc;
    plus = unc;
  } else if (isUnit(unc)) {
    if (!unitMode) {
      throw new DimensionMismatchError('Around: cannot attach a Unit uncertainty to a bare number');
    }
    const converted = unitStr ? unc.toNumeric(unitStr) : unc.toNumeric();
    const num = typeof converted === 'number' ? converted : Number(converted);
    minus = num;
    plus = num;
  } else if (
    Array.isArray(unc) &&
    unc.length === 2 &&
    typeof unc[0] === 'number' &&
    typeof unc[1] === 'number'
  ) {
    minus = unc[0];
    plus = unc[1];
  } else {
    throw new TypeError('Around: uncertainty must be a number, [minus, plus] pair, or Unit');
  }

  if (minus < 0 || plus < 0) {
    throw new RangeError('Around: uncertainty must be non-negative');
  }

  const symmetric = Object.is(minus, plus);
  const effective = symmetric ? minus : (minus + plus) / 2;

  return Object.freeze({
    isAround: true as const,
    value: val,
    uncertainty: effective,
    lowerUncertainty: minus,
    upperUncertainty: plus,
    unit: unitStr,
    symmetric,
    toString(): string {
      const suffix = unitStr ? ` ${unitStr}` : '';
      return symmetric
        ? `(${nominalNum} ± ${effective})${suffix}`
        : `(${nominalNum} +${plus}/-${minus})${suffix}`;
    },
    valueOf(): number {
      return nominalNum;
    },
  });
}

/** Lightweight numeric expression evaluator for string-mode {@link AroundReplace}. */
function evalNumericExpression(expr: string, scope: Readonly<Record<string, number>>): number {
  const src = expr.trim();
  let pos = 0;

  const skipWs = (): void => {
    while (pos < src.length && /\s/.test(src[pos]!)) pos++;
  };

  const UNARY_FUNCS: Readonly<Record<string, (x: number) => number>> = {
    sin: Math.sin,
    cos: Math.cos,
    tan: Math.tan,
    asin: Math.asin,
    acos: Math.acos,
    atan: Math.atan,
    sinh: Math.sinh,
    cosh: Math.cosh,
    tanh: Math.tanh,
    asinh: Math.asinh,
    acosh: Math.acosh,
    atanh: Math.atanh,
    exp: Math.exp,
    log: Math.log,
    ln: Math.log,
    log10: Math.log10,
    log2: Math.log2,
    sqrt: Math.sqrt,
    cbrt: Math.cbrt,
    abs: Math.abs,
  };

  const parseAdd = (): number => {
    let left = parseMul();
    for (;;) {
      skipWs();
      const ch = src[pos];
      if (ch === '+') {
        pos++;
        left += parseMul();
      } else if (ch === '-') {
        pos++;
        left -= parseMul();
      } else {
        break;
      }
    }
    return left;
  };

  const parseMul = (): number => {
    let left = parsePow();
    for (;;) {
      skipWs();
      const ch = src[pos];
      if (ch === '*') {
        pos++;
        left *= parsePow();
      } else if (ch === '/') {
        pos++;
        left /= parsePow();
      } else {
        break;
      }
    }
    return left;
  };

  const parsePow = (): number => {
    const base = parseUnary();
    skipWs();
    if (src[pos] === '^') {
      pos++;
      return base ** parsePow();
    }
    return base;
  };

  const parseUnary = (): number => {
    skipWs();
    if (src[pos] === '+') {
      pos++;
      return parseUnary();
    }
    if (src[pos] === '-') {
      pos++;
      return -parseUnary();
    }
    if (src[pos] === '(') {
      pos++;
      const v = parseAdd();
      skipWs();
      if (src[pos] !== ')') {
        throw new UnitParseError('AroundReplace: missing closing parenthesis');
      }
      pos++;
      return v;
    }
    const numMatch = /^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/.exec(src.slice(pos));
    if (numMatch) {
      pos += numMatch[0].length;
      return Number(numMatch[0]);
    }
    const idMatch = /^[A-Za-z_][A-Za-z0-9_]*/.exec(src.slice(pos));
    if (idMatch) {
      pos += idMatch[0].length;
      const ident = idMatch[0];
      skipWs();
      if (src[pos] === '(') {
        pos++;
        const arg = parseAdd();
        skipWs();
        if (src[pos] !== ')') {
          throw new UnitParseError(`AroundReplace: missing ")" for call ${ident}`);
        }
        pos++;
        const fn = UNARY_FUNCS[ident];
        if (!fn) {
          throw new RangeError(`AroundReplace: unsupported function "${ident}"`);
        }
        return fn(arg);
      }
      if (Object.hasOwn(scope, ident)) return scope[ident]!;
      if (ident === 'pi' || ident === 'PI') return Math.PI;
      if (ident === 'e' || ident === 'E') return Math.E;
      throw new RangeError(`AroundReplace: unbound symbol "${ident}"`);
    }
    throw new UnitParseError(`AroundReplace: unexpected token at "${src.slice(pos)}"`);
  };

  const res = parseAdd();
  skipWs();
  if (pos < src.length) {
    throw new UnitParseError(`AroundReplace: unexpected trailing text "${src.slice(pos)}"`);
  }
  return res;
}

/** Input binding accepted by {@link AroundReplace}. */
export type AroundBinding = number | AroundValue | UnitInstance;

function extractNominalAndUnc(entry: AroundBinding, caller: string): { nom: number; unc: number } {
  if (typeof entry === 'number') return { nom: entry, unc: 0 };
  if (isAround(entry)) return { nom: entry.valueOf(), unc: entry.uncertainty };
  if (isUnit(entry)) {
    const num = entry.toNumeric();
    const nom = typeof num === 'number' ? num : Number(num);
    const unc = typeof entry.uncertainty === 'number' ? entry.uncertainty : 0;
    return { nom, unc };
  }
  throw new TypeError(`${caller}: binding must be a number, Around, or Unit`);
}

/**
 * Propagate first-order Gaussian uncertainties through an expression string or
 * function (Wolfram `AroundReplace`):
 * $$\sigma_f = \sqrt{\sum_i \left(\frac{\partial f}{\partial x_i}\,\sigma_i\right)^2}$$
 *
 * @param target - Expression string (e.g. `'x^2 * sin(y)'`), callback accepting a variable map, or positional numeric callback
 * @param replacements - Variable map (`Record<string, number | Around | Unit>`), positional argument
 *   array, or a `VectorAround`, whose correlations then count: $\sigma_f^2 = g^T C g$ with $g$ the
 *   gradient. A `VectorAround` binds the arguments of a function in order, or `names` of a string.
 * @param names - Variable names of the components of a `VectorAround` for an expression string
 * @returns Resulting {@link AroundValue} with propagated uncertainty
 * @throws TypeError on invalid target or replacement types
 */
export function AroundReplace(
  target: string | ((vars: Record<string, number>) => number),
  replacements: Readonly<Record<string, AroundBinding>>
): AroundValue<number>;
export function AroundReplace(
  target: (...args: number[]) => number,
  replacements: readonly AroundBinding[]
): AroundValue<number>;
export function AroundReplace(
  target: (...args: number[]) => number,
  replacements: VectorAroundValue
): AroundValue<number>;
export function AroundReplace(
  target: string,
  replacements: VectorAroundValue,
  names: readonly string[]
): AroundValue<number>;
export function AroundReplace(
  target: string | ((...args: never[]) => number),
  replacements:
    Readonly<Record<string, AroundBinding>> | readonly AroundBinding[] | VectorAroundValue,
  names?: readonly string[]
): AroundValue<number> {
  if (isVectorAround(replacements)) {
    return aroundReplaceVector(target, replacements, names);
  }
  if (names !== undefined) {
    throw new TypeError('AroundReplace: names apply to a VectorAround only');
  }
  if (isReadonlyArray(replacements)) {
    if (typeof target !== 'function') {
      throw new TypeError('AroundReplace: array replacements require a function target');
    }
    const fn = target as (...args: number[]) => number;
    const extracted = (replacements as readonly AroundBinding[]).map((r) =>
      extractNominalAndUnc(r, 'AroundReplace')
    );
    const noms = extracted.map((e) => e.nom);
    const f0 = fn(...noms);
    let sumSq = 0;
    for (let i = 0; i < extracted.length; i++) {
      const sigma = extracted[i]!.unc;
      if (sigma === 0) continue;
      const x = noms[i]!;
      const h = Math.max(Math.abs(x) * 1e-6, 1e-8);
      const plusArgs = noms.slice();
      const minusArgs = noms.slice();
      plusArgs[i] = x + h;
      minusArgs[i] = x - h;
      const df = (fn(...plusArgs) - fn(...minusArgs)) / (2 * h);
      sumSq += (df * sigma) ** 2;
    }
    return Around(f0, Math.sqrt(sumSq));
  }

  if (replacements === null || typeof replacements !== 'object') {
    throw new TypeError('AroundReplace: replacements must be an object map or array');
  }

  const bindingMap = replacements as Readonly<Record<string, AroundBinding>>;
  const evalFn: (scope: Record<string, number>) => number =
    typeof target === 'string'
      ? (scope) => evalNumericExpression(target, scope)
      : typeof target === 'function'
        ? (target as (vars: Record<string, number>) => number)
        : (() => {
            throw new TypeError('AroundReplace: target must be an expression string or function');
          })();

  const keys = Object.keys(bindingMap);
  const scope: Record<string, number> = {};
  const sigmas: Record<string, number> = {};
  for (const k of keys) {
    const { nom, unc } = extractNominalAndUnc(bindingMap[k]!, 'AroundReplace');
    scope[k] = nom;
    sigmas[k] = unc;
  }

  const f0 = evalFn({ ...scope });
  let sumSq = 0;
  for (const k of keys) {
    const sigma = sigmas[k]!;
    if (sigma === 0) continue;
    const x = scope[k]!;
    const h = Math.max(Math.abs(x) * 1e-6, 1e-8);
    const plusScope = { ...scope, [k]: x + h };
    const minusScope = { ...scope, [k]: x - h };
    const df = (evalFn(plusScope) - evalFn(minusScope)) / (2 * h);
    sumSq += (df * sigma) ** 2;
  }
  return Around(f0, Math.sqrt(sumSq));
}

/** {@link AroundReplace} of correlated values. */
function aroundReplaceVector(
  target: string | ((...args: never[]) => number),
  v: VectorAroundValue,
  names: readonly string[] | undefined
): AroundValue<number> {
  let f = target as (...args: number[]) => number;
  if (typeof target === 'string') {
    if (names?.length !== v.value.length || new Set(names).size !== names.length) {
      throw new TypeError(
        'AroundReplace: an expression needs one distinct name per component of the VectorAround'
      );
    }
    f = (...args) =>
      evalNumericExpression(target, Object.fromEntries(names.map((k, i) => [k, args[i]!])));
  } else if (typeof target !== 'function') {
    throw new TypeError('AroundReplace: target must be an expression string or function');
  } else if (names !== undefined) {
    throw new TypeError('AroundReplace: names apply to an expression string only');
  }
  const { value, uncertainty } = propagateCovariance(f, v);
  return Around(value, uncertainty);
}

/**
 * Compute the mean with uncertainty (Wolfram `MeanAround`):
 * - For plain numbers or `Float64Array`: sample mean $\pm$ standard error of the mean ($s / \sqrt{n}$)
 * - For `Unit`s: converts to the first unit, returning `Around(mean Unit, sem Unit)`
 * - For `Around` values: inverse-variance weighted mean $\bar{x} = \frac{\sum x_i/\sigma_i^2}{\sum 1/\sigma_i^2}$
 *   and combined uncertainty $\sigma_{\bar{x}} = \frac{1}{\sqrt{\sum 1/\sigma_i^2}}$
 *
 * @param data - Non-empty array of numbers, `Unit`s, or `Around` values (or `Float64Array`)
 * @returns Frozen {@link AroundValue}
 * @throws TypeError on invalid input types
 * @throws RangeError if `data` is empty
 */
export function MeanAround(data: readonly number[] | Float64Array): AroundValue<number>;
export function MeanAround(data: readonly UnitInstance[]): AroundValue<UnitInstance>;
export function MeanAround(data: readonly AroundValue[]): AroundValue;
export function MeanAround(
  data: readonly number[] | Float64Array | readonly UnitInstance[] | readonly AroundValue[]
): AroundValue {
  const arr: readonly unknown[] =
    data instanceof Float64Array ? Array.from(data) : Array.isArray(data) ? data : [];
  if (!(data instanceof Float64Array) && !Array.isArray(data)) {
    throw new TypeError('MeanAround: data must be an array or Float64Array');
  }
  if (arr.length === 0) {
    throw new RangeError('MeanAround: data must not be empty');
  }

  // Case 1: Around[]
  if (isAround(arr[0])) {
    const items: AroundValue[] = [];
    const firstUnit = arr[0].unit;
    for (const el of arr) {
      if (!isAround(el)) {
        throw new TypeError('MeanAround: cannot mix Around and non-Around elements');
      }
      items.push(el);
    }
    const vals: number[] = [];
    const uncs: number[] = [];
    for (const item of items) {
      if (firstUnit !== '') {
        if (!isUnitInstance(item.value)) {
          throw new DimensionMismatchError(
            'MeanAround: cannot mix unit and dimensionless Around values'
          );
        }
        const converted = item.value.toNumeric(firstUnit);
        const nom = typeof converted === 'number' ? converted : Number(converted);
        const scaleRatio =
          item.unit === firstUnit
            ? 1
            : (() => {
                const one = new Unit(1, item.unit).toNumeric(firstUnit);
                const zero = new Unit(0, item.unit).toNumeric(firstUnit);
                return (
                  (typeof one === 'number' ? one : Number(one)) -
                  (typeof zero === 'number' ? zero : Number(zero))
                );
              })();
        vals.push(nom);
        uncs.push(item.uncertainty * Math.abs(scaleRatio));
      } else {
        if (item.unit !== '') {
          throw new DimensionMismatchError(
            'MeanAround: cannot mix dimensionless and unit Around values'
          );
        }
        vals.push(item.valueOf());
        uncs.push(item.uncertainty);
      }
    }

    const allPositive = uncs.every((u) => Number.isFinite(u) && u > 0);
    let meanVal: number;
    let combinedUnc: number;
    if (allPositive) {
      let wSum = 0;
      let wxSum = 0;
      for (let i = 0; i < vals.length; i++) {
        const w = 1 / (uncs[i]! * uncs[i]!);
        wSum += w;
        wxSum += w * vals[i]!;
      }
      meanVal = wxSum / wSum;
      combinedUnc = 1 / Math.sqrt(wSum);
    } else {
      let s = 0;
      let uSq = 0;
      for (let i = 0; i < vals.length; i++) {
        s += vals[i]!;
        uSq += uncs[i]! * uncs[i]!;
      }
      meanVal = s / vals.length;
      combinedUnc = Math.sqrt(uSq) / vals.length;
    }

    return firstUnit !== ''
      ? Around(new Unit(meanVal, firstUnit), new Unit(combinedUnc, firstUnit))
      : Around(meanVal, combinedUnc);
  }

  // Case 2: Unit[]
  if (isUnitInstance(arr[0])) {
    const targetUnit = arr[0].formatUnits();
    const nums: number[] = [];
    for (const el of arr) {
      if (!isUnitInstance(el)) {
        throw new TypeError('MeanAround: cannot mix Unit and non-Unit elements');
      }
      const n = targetUnit ? el.toNumeric(targetUnit) : el.toNumeric();
      nums.push(typeof n === 'number' ? n : Number(n));
    }
    const { mean, sem } = sampleMeanAndSem(nums);
    return Around(
      targetUnit ? new Unit(mean, targetUnit) : new Unit(mean),
      targetUnit ? new Unit(sem, targetUnit) : sem
    );
  }

  // Case 3: number[]
  const nums: number[] = [];
  for (const el of arr) {
    if (typeof el !== 'number') {
      throw new TypeError('MeanAround: expected numbers, Units, or Around values');
    }
    nums.push(el);
  }
  const { mean, sem } = sampleMeanAndSem(nums);
  return Around(mean, sem);
}

function sampleMeanAndSem(nums: readonly number[]): { mean: number; sem: number } {
  const n = nums.length;
  let total = 0;
  for (const x of nums) total += x;
  const mean = total / n;
  if (n === 1) return { mean, sem: 0 };
  let sumSq = 0;
  for (const x of nums) {
    const d = x - mean;
    sumSq += d * d;
  }
  const variance = sumSq / (n - 1);
  return { mean, sem: Math.sqrt(variance / n) };
}

/** Re-export helper type for dimension vectors used by downstream callers. */
export type { SiDimensionVector };
