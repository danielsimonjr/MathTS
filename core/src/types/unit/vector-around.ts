/**
 * Vectors of correlated uncertain values (Wolfram `VectorAround`).
 *
 * @packageDocumentation
 */

import { isUnit } from '../../type-guards/is.js';
import { Unit } from './index.js';
import { DimensionMismatchError } from './errors.js';
import { Around, isAround, type AroundValue } from './quantities.js';
import type { VectorAroundValue } from './covariance-propagation.js';
import type { UnitInstance } from './unit-types.js';

/** Uncertainty of a {@link VectorAround}: deviations, a covariance matrix, or `[deviations, correlation]`. */
export type VectorAroundUncertainty =
  | readonly (number | UnitInstance)[]
  | readonly (readonly number[])[]
  | readonly [readonly (number | UnitInstance)[], readonly (readonly number[])[]];

const asNumber = (v: unknown): number => (typeof v === 'number' ? v : Number(v));

/** A deviation in the unit `unitStr`; the zero point of `degC` and `degF` does not count. */
function deviation(d: unknown, unitStr: string, i: number): number {
  let out: number;
  if (isUnit(d)) {
    const u = d as UnitInstance;
    if (unitStr === '') {
      throw new DimensionMismatchError(
        `VectorAround: uncertainty[${i}] is a Unit but the value is a plain number`
      );
    }
    const own = u.formatUnits();
    const zero = own === unitStr ? 0 : asNumber(new Unit(0, own).toNumeric(unitStr));
    out = asNumber(u.toNumeric(unitStr)) - zero;
  } else if (typeof d === 'number') {
    out = d;
  } else {
    throw new TypeError(`VectorAround: uncertainty[${i}] must be a number or Unit`);
  }
  if (!(out >= 0) || !Number.isFinite(out)) {
    throw new RangeError(`VectorAround: uncertainty[${i}] must be finite and non-negative`);
  }
  return out;
}

/** Read an `n x n` symmetric matrix of finite numbers. */
function symmetricMatrix(m: unknown, n: number, role: string): number[][] {
  const rows = m as readonly unknown[];
  if (
    !Array.isArray(rows) ||
    rows.length !== n ||
    !rows.every((r) => Array.isArray(r) && r.length === n)
  ) {
    throw new RangeError(`VectorAround: the ${role} must be a ${n} x ${n} matrix`);
  }
  const out = rows.map((r) =>
    (r as unknown[]).map((v) => {
      if (typeof v !== 'number') {
        throw new TypeError(`VectorAround: the ${role} must hold numbers`);
      }
      if (!Number.isFinite(v)) throw new RangeError(`VectorAround: the ${role} must be finite`);
      return v;
    })
  );
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < i; j++) {
      const [a, b] = [out[i]![j]!, out[j]![i]!];
      if (Math.abs(a - b) > 1e-10 * Math.max(Math.abs(a), Math.abs(b))) {
        throw new RangeError(`VectorAround: the ${role} must be symmetric`);
      }
    }
  }
  return out;
}

/** Reject a correlation matrix with a negative eigenvalue, by a pivoted Cholesky factorization. */
function assertPositiveSemidefinite(correlation: readonly (readonly number[])[]): void {
  const a = correlation.map((r) => r.slice());
  const n = a.length;
  const tol = 1e-10 * n;
  const left = a.map((_, i) => i);
  while (left.length > 0) {
    const p = left.reduce((best, i) => (a[i]![i]! > a[best]![best]! ? i : best));
    const pivot = a[p]![p]!;
    if (pivot <= tol) {
      // Every entry of the remaining block of a semidefinite matrix is then zero as well.
      if (left.some((i) => left.some((j) => Math.abs(a[i]![j]!) > Math.sqrt(tol)))) break;
      return;
    }
    left.splice(left.indexOf(p), 1);
    for (const i of left) {
      for (const j of left) a[i]![j]! -= (a[i]![p]! * a[p]![j]!) / pivot;
    }
  }
  if (left.length > 0) {
    throw new RangeError('VectorAround: the covariance matrix must be positive semidefinite');
  }
}

/**
 * Construct a vector of uncertain values that may be correlated (Wolfram `VectorAround`).
 *
 * - `VectorAround([x1, x2], [d1, d2])`: independent values with standard uncertainties `d_i`
 * - `VectorAround([x1, x2], cov)`: correlated values with the covariance matrix `cov`
 * - `VectorAround([x1, x2], [[d1, d2], corr])`: uncertainties with a correlation matrix
 * - `VectorAround([a1, a2])`: independent {@link AroundValue}s
 *
 * The values may be Units of different dimensions. The numbers of a covariance matrix then count the
 * products of the units of the values.
 *
 * @param values - Nominal numbers or Units, or `Around` values with symmetric uncertainties
 * @param uncertainty - Uncertainties, covariance matrix, or `[uncertainties, correlation]`
 * @returns Frozen {@link VectorAroundValue}
 * @throws TypeError on an entry of a wrong type
 * @throws RangeError on an empty vector, wrong lengths, a negative or non-finite uncertainty, or a
 *   matrix that is not symmetric and positive semidefinite
 * @throws DimensionMismatchError on an uncertainty of another dimension than its value
 *
 * @example
 * ```typescript
 * const v = VectorAround([1, 2], [[0.04, 0.01], [0.01, 0.09]]);
 * v.uncertainty; // [0.2, 0.3]
 * AroundReplace((x, y) => x + y, v).uncertainty; // sqrt(0.04 + 0.09 + 2 * 0.01)
 * ```
 */
export function VectorAround(
  values: readonly (number | UnitInstance)[],
  uncertainty: VectorAroundUncertainty
): VectorAroundValue;
export function VectorAround(values: readonly AroundValue[]): VectorAroundValue;
export function VectorAround(
  values: readonly (number | UnitInstance)[] | readonly AroundValue[],
  uncertainty?: VectorAroundUncertainty
): VectorAroundValue {
  if (!Array.isArray(values)) throw new TypeError('VectorAround: values must be an array');
  const n = values.length;
  if (n === 0) throw new RangeError('VectorAround: values must not be empty');

  let spread: unknown = uncertainty;
  let nominal: readonly unknown[] = values;
  if (uncertainty === undefined) {
    if (!values.every(isAround)) {
      throw new TypeError('VectorAround: pass the uncertainties, or a vector of Around values');
    }
    const items = values as readonly AroundValue[];
    if (items.some((a) => !a.symmetric)) {
      throw new RangeError('VectorAround: an asymmetric Around has no covariance');
    }
    nominal = items.map((a) => a.value);
    spread = items.map((a) => a.uncertainty);
  }

  const x = nominal.map((v, i) => {
    if (typeof v === 'number') return v;
    if (isUnit(v)) return v as UnitInstance;
    throw new TypeError(`VectorAround: values[${i}] must be a number or Unit`);
  });
  const units = x.map((v) => (typeof v === 'number' ? '' : v.formatUnits()));

  if (!Array.isArray(spread)) {
    throw new TypeError('VectorAround: the uncertainty must be an array or a matrix');
  }
  const given = spread as readonly unknown[];
  const withCorrelation =
    given.length === 2 && Array.isArray(given[1]) && Array.isArray((given[1] as unknown[])[0]);
  let sigma: number[];
  let covariance: number[][];
  let correlation: number[][];
  if (withCorrelation || !given.some(Array.isArray)) {
    const deltas = withCorrelation ? given[0] : given;
    if (!Array.isArray(deltas) || deltas.length !== n) {
      throw new RangeError(`VectorAround: expected ${n} uncertainties`);
    }
    sigma = deltas.map((d, i) => deviation(d, units[i]!, i));
    correlation = withCorrelation
      ? symmetricMatrix(given[1], n, 'correlation matrix')
      : sigma.map((_, i) => sigma.map((_s, j) => (i === j ? 1 : 0)));
    if (correlation.some((r, i) => Math.abs(r[i]! - 1) > 1e-10)) {
      throw new RangeError('VectorAround: the correlation matrix must have a unit diagonal');
    }
    covariance = correlation.map((r, i) => r.map((c, j) => c * sigma[i]! * sigma[j]!));
  } else {
    covariance = symmetricMatrix(given, n, 'covariance matrix');
    if (covariance.some((r, i) => r[i]! < 0)) {
      throw new RangeError('VectorAround: a variance must be non-negative');
    }
    sigma = covariance.map((r, i) => Math.sqrt(r[i]!));
    correlation = covariance.map((r, i) =>
      r.map((c, j) => {
        if (i === j) return 1;
        const scale = sigma[i]! * sigma[j]!;
        if (scale === 0 && c !== 0) {
          throw new RangeError('VectorAround: the covariance matrix must be positive semidefinite');
        }
        return scale === 0 ? 0 : c / scale;
      })
    );
  }
  assertPositiveSemidefinite(correlation);

  const toArray = (): AroundValue[] =>
    x.map((v, i) => (typeof v === 'number' ? Around(v, sigma[i]!) : Around(v, sigma[i]!)));
  return Object.freeze({
    isVectorAround: true as const,
    value: Object.freeze(x),
    uncertainty: Object.freeze(sigma),
    covariance: Object.freeze(covariance.map((r) => Object.freeze(r))),
    correlation: Object.freeze(correlation.map((r) => Object.freeze(r))),
    unit: Object.freeze(units),
    toArray,
    toString: () => `{${toArray().join(', ')}}`,
  });
}
