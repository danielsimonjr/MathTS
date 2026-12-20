/**
 * Shared strip/re-attach Unit adapters for numerical routines.
 * @packageDocumentation
 */

import {
  Unit,
  isBigNumber,
  isComplex,
  isFraction,
  isMatrix,
  isUnit,
  type UnitInstance,
} from '@danielsimonjr/mathts-core';
import { DimensionError } from '@danielsimonjr/mathts-core/internal';
import { isNativeMatrix } from '@danielsimonjr/mathts-matrix';
import {
  numberVector,
  vectorCoordinates,
  vectorMatrixEntries,
  type ScientificVector,
  type VectorMatrix,
} from '@danielsimonjr/mathts-matrix/internal';

/** Scalar or Unit input accepted by unit-aware numerical routines. */
export type NumericOrUnit = number | UnitInstance;

/** Vector input that may hold plain numbers or Unit quantities. */
export type NumericOrUnitVector =
  ScientificVector | readonly UnitInstance[] | readonly NumericOrUnit[];

/** Type-narrowing wrapper around `isUnit`. */
export function isUnitValue(x: unknown): x is UnitInstance {
  return isUnit(x);
}

/** Clone a Unit as a valueless unit template preserving units and prefix. */
export function valuelessUnit(u: UnitInstance): UnitInstance {
  const copy = u.clone();
  copy.value = null;
  copy.clearExactSI();
  return copy;
}

/** Convert a Unit's value to a plain JS number in `target`, checking valuation and dimension. */
export function unitToNumber(
  fn: string,
  u: UnitInstance,
  target: UnitInstance,
  role: string
): number {
  if (u.value == null) throw new TypeError(`${fn}: ${role} cannot be a valueless unit`);
  if (!u.equalBase(target)) {
    throw new DimensionError(
      `${fn}: incompatible units for ${role} (${u.formatUnits()} vs ${target.formatUnits()})`
    );
  }
  const raw = u.toNumeric(target);
  if (typeof raw === 'number') return raw;
  if (isComplex(raw)) throw new TypeError(`${fn}: complex Unit not supported for ${role}`);
  if (isBigNumber(raw) || isFraction(raw)) return Number(raw.valueOf());
  if (typeof raw === 'bigint') return Number(raw);
  throw new TypeError(`${fn}: unsupported Unit value for ${role}`);
}

/** Convert a Unit to a finite JS number in `target`. */
export function unitToFiniteNumber(
  fn: string,
  u: UnitInstance,
  target: UnitInstance,
  role: string
): number {
  const n = unitToNumber(fn, u, target, role);
  if (!Number.isFinite(n)) throw new RangeError(`${fn}: ${role} must be finite`);
  return n;
}

/** Re-attach `template` to a numeric result; dimensionless or non-finite values stay numbers. */
export function wrapUnit(value: number, template: UnitInstance | null): NumericOrUnit {
  if (template === null || !Number.isFinite(value)) return value;
  const wrapped = new Unit(value, template);
  return wrapped.hasBase('NONE')
    ? typeof wrapped.value === 'number'
      ? wrapped.value
      : Number(wrapped.value)
    : wrapped;
}

/** Re-attach `yUnit * xUnit` to an integral result; dimensionless products simplify to numbers. */
export function attachIntegralUnit(
  value: number,
  yUnit: UnitInstance | null,
  xUnit: UnitInstance | null
): NumericOrUnit {
  if ((yUnit === null && xUnit === null) || !Number.isFinite(value)) return value;
  if (yUnit !== null && xUnit === null) return wrapUnit(value, yUnit);
  if (yUnit === null && xUnit !== null) return wrapUnit(value, xUnit);
  const product = new Unit(value, yUnit!).multiply(new Unit(1, xUnit!));
  if (isUnitValue(product) && product.hasBase('NONE')) {
    return typeof product.value === 'number' ? product.value : Number(product.value);
  }
  return product as NumericOrUnit;
}

function readRawVectorEntries(fn: string, input: unknown): readonly unknown[] | null {
  if (Array.isArray(input)) return input;
  if (isNativeMatrix(input) || isMatrix(input)) {
    return vectorMatrixEntries(fn, input as VectorMatrix);
  }
  return null;
}

/** Extract a homogeneous numeric or Unit vector, converting Units to the first entry's unit. */
export function extractNumericOrUnitVector(
  fn: string,
  input: unknown,
  role: string
): { values: number[]; unit: UnitInstance | null } {
  const entries = readRawVectorEntries(fn, input);
  if (entries === null) {
    return { values: vectorCoordinates(fn, input as ScientificVector), unit: null };
  }
  if (!entries.some(isUnitValue)) {
    return {
      values: Array.isArray(input) ? (input as number[]) : numberVector(fn, entries),
      unit: null,
    };
  }
  const first = entries[0];
  if (!isUnitValue(first)) {
    throw new TypeError(`${fn}: ${role} cannot mix Unit and non-Unit values`);
  }
  if (first.value == null) throw new TypeError(`${fn}: ${role} contains a valueless unit`);
  const base = valuelessUnit(first);
  const values = entries.map((e, i) => {
    if (!isUnitValue(e)) {
      throw new TypeError(`${fn}: ${role} cannot mix Unit and non-Unit values (at index ${i})`);
    }
    return unitToNumber(fn, e, base, `${role}[${i}]`);
  });
  return { values, unit: base };
}

/** Extract a parameter vector where each entry may independently be a number or Unit. */
export function extractHeterogeneousUnitVector(
  fn: string,
  input: unknown,
  role: string
): { values: number[]; units: (UnitInstance | null)[]; hasUnits: boolean } {
  const entries = readRawVectorEntries(fn, input);
  if (entries === null) {
    const plain = vectorCoordinates(fn, input as ScientificVector);
    return { values: plain, units: plain.map(() => null), hasUnits: false };
  }
  if (!entries.some(isUnitValue)) {
    const plain = Array.isArray(input) ? (input as number[]) : numberVector(fn, entries);
    return { values: plain, units: plain.map(() => null), hasUnits: false };
  }
  const values = new Array<number>(entries.length);
  const units = new Array<UnitInstance | null>(entries.length);
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    if (isUnitValue(e)) {
      if (e.value == null) throw new TypeError(`${fn}: ${role} contains a valueless unit`);
      const u = valuelessUnit(e);
      units[i] = u;
      values[i] = unitToFiniteNumber(fn, e, u, `${role}[${i}]`);
    } else if (typeof e === 'number') {
      units[i] = null;
      values[i] = e;
    } else {
      throw new TypeError(`${fn}: ${role}[${i}] must be a number or Unit`);
    }
  }
  return { values, units, hasUnits: true };
}

/** Convert a scalar query point against the coordinate vector's unit. */
export function convertQueryPoint(
  fn: string,
  x: unknown,
  xUnit: UnitInstance | null,
  role: string
): number {
  if (xUnit !== null) {
    if (!isUnitValue(x)) {
      throw new TypeError(`${fn}: ${role} must be a Unit compatible with ${xUnit.formatUnits()}`);
    }
    return unitToNumber(fn, x, xUnit, role);
  }
  if (isUnitValue(x)) {
    throw new TypeError(`${fn}: ${role} is a Unit but coordinates are plain numbers`);
  }
  if (typeof x !== 'number') throw new TypeError(`${fn}: ${role} must be a number`);
  return x;
}

/** Normalize scalar or Unit interval bounds `[a, b]` to numeric coordinates in `a`'s unit. */
export function normalizeLimits(
  fn: string,
  a: unknown,
  b: unknown
): { aNum: number; bNum: number; xUnit: UnitInstance | null } {
  const aU = isUnitValue(a);
  const bU = isUnitValue(b);
  if (aU !== bU) throw new TypeError(`${fn}: limits cannot mix Unit and non-Unit values`);
  if (aU && bU) {
    if (a.value == null) throw new TypeError(`${fn}: lower limit cannot be a valueless unit`);
    const xUnit = valuelessUnit(a);
    return {
      aNum: unitToFiniteNumber(fn, a, xUnit, 'lower limit'),
      bNum: unitToFiniteNumber(fn, b, xUnit, 'upper limit'),
      xUnit,
    };
  }
  return { aNum: a as number, bNum: b as number, xUnit: null };
}

/** Wrap a callback `f(x)` to pass/strip Units lazily and enforce consistent dimensions. */
export function createUnitCallbackAdapter(
  fn: string,
  f: (x: never) => unknown,
  xUnit: UnitInstance | null,
  role: string
): { call: (xNum: number) => number; getYUnit: () => UnitInstance | null | undefined } {
  let yUnit: UnitInstance | null | undefined = undefined;
  return {
    call: (xNum: number): number => {
      const raw = f((xUnit !== null ? new Unit(xNum, xUnit) : xNum) as never);
      if (yUnit === undefined) {
        if (isUnitValue(raw)) {
          if (raw.value == null) throw new TypeError(`${fn}: ${role} returned a valueless unit`);
          yUnit = valuelessUnit(raw);
          return unitToNumber(fn, raw, yUnit, role);
        }
        if (typeof raw === 'number') {
          yUnit = null;
          return raw;
        }
        throw new TypeError(`${fn}: ${role} must return a number or Unit`);
      }
      if (yUnit !== null) {
        if (!isUnitValue(raw)) {
          throw new TypeError(`${fn}: ${role} returned a non-Unit where a Unit was expected`);
        }
        return unitToNumber(fn, raw, yUnit, role);
      }
      if (isUnitValue(raw) || typeof raw !== 'number') {
        throw new TypeError(`${fn}: ${role} must return a number`);
      }
      return raw;
    },
    getYUnit: () => yUnit,
  };
}
