/**
 * The Siegel (Riemann) theta function of any genus (Wolfram `SiegelTheta`), #1632.
 *
 * @packageDocumentation
 */

import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import type { Cx } from '@danielsimonjr/mathts-core/special';
import { boxComplex, complexArgument, realArgument } from '../broadcast-kernel.js';

/** A complex vector of the theta function. */
export type ThetaVector = readonly (number | Complex)[];

/** A square complex matrix given by its rows. */
export type ThetaMatrix = readonly (readonly (number | Complex)[])[];

/** The characteristics `[nu1, nu2]`: two real vectors. */
export type ThetaCharacteristics = readonly [readonly number[], readonly number[]];

/** Upper bound of the number of lattice points in the sum (about a second of work). */
const MAX_LATTICE_POINTS = 5_000_000;

function readMatrix(name: string, omega: unknown): Cx[][] {
  if (!Array.isArray(omega) || omega.length === 0) {
    throw new TypeError(`${name}: Omega must be a non-empty square matrix (an array of rows)`);
  }
  const p = omega.length;
  const rows = omega.map((row: unknown, i) => {
    if (!Array.isArray(row) || row.length !== p) {
      throw new TypeError(
        `${name}: Omega must be a square matrix; row ${i} does not have ${p} entries`
      );
    }
    return row.map((v: unknown, j) => complexArgument(name, `Omega[${i}][${j}]`, v));
  });
  for (let i = 0; i < p; i++) {
    for (let j = 0; j < i; j++) {
      const a = rows[i][j];
      const b = rows[j][i];
      const size = Math.hypot(a.re, a.im) + Math.hypot(b.re, b.im);
      if (Math.hypot(a.re - b.re, a.im - b.im) > 1e-12 * size) {
        throw new RangeError(`${name}: Omega must be symmetric`);
      }
    }
  }
  return rows;
}

function readVector<T>(
  name: string,
  label: string,
  v: unknown,
  p: number,
  read: (label: string, value: unknown) => T
): T[] {
  if (!Array.isArray(v)) throw new TypeError(`${name}: ${label} must be an array`);
  if (v.length !== p)
    throw new RangeError(`${name}: ${label} must have ${p} elements, got ${v.length}`);
  return v.map((value: unknown, i) => read(`${label}[${i}]`, value));
}

/** Upper triangular `R` with `Y = R^T R`, or a RangeError if `Y` is not positive definite. */
function upperCholesky(name: string, y: readonly number[][]): number[][] {
  const p = y.length;
  const r = Array.from({ length: p }, () => new Array<number>(p).fill(0));
  for (let i = 0; i < p; i++) {
    for (let j = i; j < p; j++) {
      let sum = y[i][j];
      for (let k = 0; k < i; k++) sum -= r[k][i] * r[k][j];
      if (i === j) {
        if (!(sum > 0) || !Number.isFinite(sum)) {
          throw new RangeError(`${name}: the imaginary part of Omega must be positive definite`);
        }
        r[i][i] = Math.sqrt(sum);
      } else {
        r[i][j] = sum / r[i][i];
      }
    }
  }
  return r;
}

/** Solve `R^T R c = b`. */
function choleskySolve(r: readonly number[][], b: readonly number[]): number[] {
  const p = b.length;
  const c = [...b];
  for (let i = 0; i < p; i++) {
    for (let k = 0; k < i; k++) c[i] -= r[k][i] * c[k];
    c[i] /= r[i][i];
  }
  for (let i = p - 1; i >= 0; i--) {
    for (let k = i + 1; k < p; k++) c[i] -= r[i][k] * c[k];
    c[i] /= r[i][i];
  }
  return c;
}

/**
 * Siegel theta function (Wolfram `SiegelTheta[Omega, s]`), the Riemann theta function of genus
 * `p = s.length`:
 *
 *     sum over n in Z^p of exp(i pi t.Omega.t + 2 pi i t.s),   t = n
 *
 * With characteristics, `SiegelTheta([nu1, nu2], Omega, s)`, the vector is `t = n + nu1` and the
 * phase is `2 pi i t.(s + nu2)`.
 *
 * `Omega` must be symmetric with a positive definite imaginary part. For `p = 1` the function is
 * `theta_3(pi s, exp(i pi Omega))`. The sum runs over all lattice points of an ellipsoid whose
 * complement contributes less than the rounding error. The number of points grows like
 * `det(Im Omega)^(-1/2)`, and a sum above 5,000,000 points throws.
 *
 * @param first - `Omega`, a `p x p` matrix of numbers or `Complex` values as an array of rows; or
 *   the characteristics `[nu1, nu2]` when there are three arguments
 * @param second - `s`, a vector of `p` numbers or `Complex` values; or `Omega`
 * @param third - `s` when the characteristics are given
 * @returns The value
 * @throws TypeError if an argument has a wrong type or `Omega` is not square
 * @throws RangeError if the sizes differ, `Omega` is not symmetric, its imaginary part is not
 *   positive definite, or the sum needs too many points
 *
 * @example
 * SiegelTheta([[new Complex(0, 1)]], [0]) // 1.0864348112133080 + 0i
 */
export function SiegelTheta(omega: ThetaMatrix, s: ThetaVector): Complex;
export function SiegelTheta(
  characteristics: ThetaCharacteristics,
  omega: ThetaMatrix,
  s: ThetaVector
): Complex;
export function SiegelTheta(
  first: ThetaMatrix | ThetaCharacteristics,
  second: ThetaVector | ThetaMatrix,
  third?: ThetaVector
): Complex {
  const name = 'SiegelTheta';
  const withCharacteristics = third !== undefined;
  const omega = readMatrix(name, withCharacteristics ? second : first);
  const p = omega.length;
  const s = readVector(name, 's', withCharacteristics ? third : second, p, (label, v) =>
    complexArgument(name, label, v)
  );
  let nu1 = new Array<number>(p).fill(0);
  let nu2 = nu1;
  if (withCharacteristics) {
    if (!Array.isArray(first) || first.length !== 2 || first.some((v) => isComplex(v))) {
      throw new TypeError(`${name}: the characteristics must be a pair [nu1, nu2] of vectors`);
    }
    const real = (label: string, v: unknown): number => realArgument(name, label, v);
    nu1 = readVector(name, 'nu1', first[0], p, real);
    nu2 = readVector(name, 'nu2', first[1], p, real);
  }
  const numbers = [...omega.flat(), ...s].flatMap((z) => [z.re, z.im]).concat(nu1, nu2);
  if (numbers.some((v) => Number.isNaN(v))) return new Complex(NaN, NaN);
  if (!numbers.every(Number.isFinite)) {
    throw new RangeError(`${name}: every argument must be finite`);
  }
  const imaginary = omega.map((row, i) => row.map((v, j) => (v.im + omega[j][i].im) / 2));
  const r = upperCholesky(name, imaginary);
  // |term| = exp(-pi |R (t + c)|^2 + pi |R c|^2) with Y c = Im s.
  const c = choleskySolve(
    r,
    s.map((v) => v.im)
  );
  const peak = r.reduce((sum, row) => {
    const v = row.reduce((acc, rij, j) => acc + rij * c[j], 0);
    return sum + v * v;
  }, 0);
  const offset = nu1.map((v, i) => v + c[i]);

  // The rounded point bounds the distance of the nearest one; terms below exp(-42 - 3p) of the
  // largest are dropped.
  let nearest = 0;
  {
    const point = new Array<number>(p).fill(0);
    for (let i = p - 1; i >= 0; i--) {
      let center = 0;
      for (let j = i + 1; j < p; j++) center += r[i][j] * point[j];
      const ideal = -center / r[i][i] - offset[i];
      point[i] = Math.round(ideal) + offset[i];
      nearest += (r[i][i] * point[i] + center) ** 2;
    }
  }
  const radius2 = nearest + (42 + 3 * p) / Math.PI;

  let re = 0;
  let im = 0;
  let count = 0;
  const y = new Array<number>(p).fill(0);
  const t = new Array<number>(p).fill(0);
  const addTerm = (distance2: number): void => {
    if (++count > MAX_LATTICE_POINTS) {
      throw new RangeError(
        `${name}: the sum needs more than ${MAX_LATTICE_POINTS} lattice points (Im Omega is too small)`
      );
    }
    let phase = 0;
    for (let i = 0; i < p; i++) {
      let row = 2 * (s[i].re + nu2[i]);
      for (let j = 0; j < p; j++) row += omega[i][j].re * t[j];
      phase += t[i] * row;
    }
    // exp(i pi phase): reduce modulo 2 before the multiplication by pi.
    const angle = Math.PI * (phase - 2 * Math.round(phase / 2));
    const size = Math.exp(-Math.PI * (distance2 - nearest));
    re += size * Math.cos(angle);
    im += size * Math.sin(angle);
  };
  const descend = (level: number, used: number): void => {
    let center = 0;
    for (let j = level + 1; j < p; j++) center += r[level][j] * y[j];
    const middle = -center / r[level][level] - offset[level];
    const reach = Math.sqrt(Math.max(0, radius2 - used)) / r[level][level];
    for (let n = Math.ceil(middle - reach); n <= middle + reach; n++) {
      t[level] = n + nu1[level];
      y[level] = n + offset[level];
      const v = r[level][level] * y[level] + center;
      const total = used + v * v;
      if (total > radius2) continue;
      if (level === 0) addTerm(total);
      else descend(level - 1, total);
    }
  };
  descend(p - 1, 0);
  const scale = Math.exp(Math.PI * (peak - nearest));
  return boxComplex({ re: re * scale, im: im * scale });
}
