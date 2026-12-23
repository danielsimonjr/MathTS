/**
 * Scales of physical units as plain factors or valued Units, with the conversions between a
 * quantity and its number in such a scale. No dependency on the matrix bridge, so the solvers of
 * `operations/` can use it.
 * @packageDocumentation
 */

import {
  Unit,
  isBigNumber,
  isComplex,
  isFraction,
  isUnit,
  type UnitInstance,
} from '@danielsimonjr/mathts-core';
import { DimensionError } from '@danielsimonjr/mathts-core/internal';

/** Scalar or Unit input accepted by unit-aware numerical routines. */
export type NumericOrUnit = number | UnitInstance;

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

/** Coerce a scalar Unit operation result (e.g. `divide` / `multiply`) to a JS number or Unit. */
export function coerceUnitProductOrQuotient(raw: unknown): NumericOrUnit {
  if (isUnitValue(raw)) {
    if (raw.hasBase('NONE')) {
      return typeof raw.value === 'number' ? raw.value : Number(raw.value);
    }
    return raw;
  }
  if (typeof raw === 'number') return raw;
  if (isBigNumber(raw) || isFraction(raw)) return Number(raw.valueOf());
  if (typeof raw === 'bigint') return Number(raw);
  throw new TypeError('numeric-unit-adapters: unsupported derived unit result');
}

/**
 * Compute the target unit scale `numUnit^numPower / denUnit^denPower` as a `UnitInstance`
 * when dimensional, or a plain numeric scale factor when dimensionless (e.g. `cm / m = 0.01`).
 */
export function derivedUnitScale(
  numUnit: UnitInstance | null,
  denUnit: UnitInstance | null,
  denPower = 1,
  numPower = 1
): NumericOrUnit {
  let num: NumericOrUnit = 1;
  if (numUnit !== null) {
    const base = new Unit(1, numUnit);
    num = numPower === 1 ? base : coerceUnitProductOrQuotient(base.pow(numPower));
  }
  let den: NumericOrUnit = 1;
  if (denUnit !== null) {
    const base = new Unit(1, denUnit);
    den = denPower === 1 ? base : coerceUnitProductOrQuotient(base.pow(denPower));
  }
  if (isUnitValue(num) && isUnitValue(den)) {
    return coerceUnitProductOrQuotient(num.divide(den));
  }
  if (isUnitValue(num)) return num;
  if (isUnitValue(den)) return coerceUnitProductOrQuotient(new Unit(1).divide(den));
  return num / den;
}

/**
 * Convert a scalar or Unit value to the numeric magnitude expressed in `scale`
 * (produced by {@link derivedUnitScale} or a valueless `UnitInstance`), checking
 * dimension compatibility and optional finiteness.
 */
export function convertToUnitScale(
  fn: string,
  raw: unknown,
  scale: NumericOrUnit,
  role: string,
  requireFinite = true
): number {
  let num: number;
  if (isUnitValue(scale)) {
    if (!isUnitValue(raw)) {
      throw new TypeError(`${fn}: ${role} must be a Unit compatible with ${scale.formatUnits()}`);
    }
    const target = valuelessUnit(scale);
    const scaleNum = scale.value == null ? 1 : unitToNumber(fn, scale, target, role);
    num = unitToNumber(fn, raw, target, role) / scaleNum;
  } else {
    if (isUnitValue(raw)) {
      if (raw.value == null) throw new TypeError(`${fn}: ${role} cannot be a valueless unit`);
      if (!raw.hasBase('NONE')) {
        throw new DimensionError(
          `${fn}: ${role} has unit (${raw.formatUnits()}) where a dimensionless value was expected`
        );
      }
      const v = typeof raw.value === 'number' ? raw.value : Number(raw.value);
      num = v / scale;
    } else if (typeof raw === 'number') {
      num = raw / scale;
    } else {
      throw new TypeError(`${fn}: ${role} must be a number`);
    }
  }
  if (requireFinite && !Number.isFinite(num)) {
    throw new RangeError(`${fn}: ${role} must be finite`);
  }
  return num;
}
