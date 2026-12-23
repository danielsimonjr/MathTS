/**
 * Spherical Legendre functions, all-order spherical harmonics (`scipy.special.sph_legendre_p`,
 * `sph_legendre_p_all`, `sph_harm_y_all`) and the Wigner D-function (Wolfram `WignerD`), #1632.
 *
 * The spherical Legendre function of degree `n` and order `m` is
 * `sqrt((2n+1)/(4 pi) (n-m)!/(n+m)!) P_n^m(cos theta)` with the Condon–Shortley phase, so
 * `Y_n^m(theta, phi) = P(n, m, theta) exp(i m phi)`.
 *
 * @packageDocumentation
 */

import { Complex } from '@danielsimonjr/mathts-core';
import { _lgamma } from '@danielsimonjr/mathts-core/special';
import { assertAllocSize, assertLoopOrder } from '../../shared/limits.js';
import { integerArgument, realArgument } from '../broadcast-kernel.js';
import { jacobiP } from '../gamma-zeta/polygamma-orthopoly.js';

/** Highest degree: the columns take O(n) steps each. */
const MAX_SPHERICAL_DEGREE = 10_000_000;

/** The number of theta derivatives to return with a value: 0, 1 or 2. */
export type SphericalDerivativeOrder = 0 | 1 | 2;

/**
 * The spherical Legendre functions of order `m >= 0` and degrees `m..n` at a polar angle in
 * `[0, pi]`. The recurrence in the degree is forward stable; a separate logarithmic scale keeps
 * `sin(theta)^m` from underflowing before the recurrence grows back.
 */
function legendreColumn(n: number, m: number, theta: number): Float64Array {
  const out = new Float64Array(Math.max(0, n - m + 1));
  if (out.length === 0) return out;
  const x = Math.cos(theta);
  const s = Math.abs(Math.sin(theta));
  // ln |P_m^m| = (ln((2m+1)/(4 pi)) + sum_k ln((2k-1)/(2k))) / 2 + m ln s
  let product = (2 * m + 1) / (4 * Math.PI);
  let logScale = 0;
  let value = 1;
  for (let k = 1; k <= m; k++) {
    product *= (2 * k - 1) / (2 * k);
    value *= -s;
    if (Math.abs(value) < 1e-200) {
      if (value === 0) return out;
      value *= 1e200;
      logScale -= 200 * Math.LN10;
    }
  }
  let current = value * Math.sqrt(product);
  let previous = 0;
  let unscale = Math.exp(logScale);
  out[0] = current * unscale;
  let oldFactor = 0;
  for (let l = m + 1; l <= n; l++) {
    const factor = Math.sqrt((4 * l * l - 1) / ((l - m) * (l + m)));
    const next = factor * (x * current - (oldFactor === 0 ? 0 : previous / oldFactor));
    previous = current;
    current = next;
    oldFactor = factor;
    if (logScale < 0 && Math.abs(current) > 1e150) {
      current *= 1e-200;
      previous *= 1e-200;
      logScale += 200 * Math.LN10;
      unscale = Math.exp(logScale);
    }
    out[l - m] = current * unscale;
  }
  return out;
}

/** Reflect a polar angle into `[0, pi]`; `sign` is the sign of `d(theta')/d(theta)`. */
function foldPolarAngle(theta: number): { angle: number; sign: number } {
  if (theta >= 0 && theta <= Math.PI) return { angle: theta, sign: 1 };
  const turn = 2 * Math.PI;
  const rest = theta - turn * Math.floor(theta / turn);
  return rest <= Math.PI ? { angle: rest, sign: 1 } : { angle: turn - rest, sign: -1 };
}

/** `sqrt((n - m)(n + m + 1))`, the ladder coefficient from order `m` to `m + 1`. */
function ladder(n: number, m: number): number {
  return Math.sqrt(Math.max(0, (n - m) * (n + m + 1)));
}

/**
 * The first derivative with respect to theta by the ladder relation
 * `2 P'_m = c(m) P_{m+1} - c(m-1) P_{m-1}`, which has no pole at the poles of the sphere.
 */
function ladderDerivative(n: number, m: number, at: (order: number) => number): number {
  return (ladder(n, m) * at(m + 1) - ladder(n, m - 1) * at(m - 1)) / 2;
}

/** `[P, P', P'']` up to `diffN` for one degree, from the values of the neighbouring orders. */
function withDerivatives(
  n: number,
  m: number,
  sign: number,
  diffN: number,
  at: (order: number) => number
): number[] {
  const out = [at(m)];
  if (diffN >= 1) out.push(sign * ladderDerivative(n, m, at));
  if (diffN >= 2) out.push(ladderDerivative(n, m, (k) => ladderDerivative(n, k, at)));
  return out;
}

function checkDerivativeOrder(name: string, diffN: unknown): number {
  const order = integerArgument(name, 'diffN', diffN, 0);
  if (order > 2) throw new RangeError(`${name}: diffN must be 0, 1 or 2, got ${order}`);
  return order;
}

/**
 * Spherical Legendre function of the first kind
 * `sqrt((2n+1)/(4 pi) (n-m)!/(n+m)!) P_n^m(cos theta)` (`scipy.special.sph_legendre_p`), with the
 * Condon–Shortley phase. It equals `sphericalHarmonic(n, m, theta, 0)`.
 *
 * With `diffN` of 1 or 2 the result is the array of the value and its first `diffN` derivatives
 * with respect to `theta`. The value is 0 for `|m| > n`. An angle outside `[0, pi]` is reflected
 * into that range, as in SciPy.
 *
 * @param n - Degree, a non-negative integer
 * @param m - Order, an integer
 * @param theta - Polar angle in radians
 * @param diffN - Number of theta derivatives to add (0, 1 or 2; default 0)
 * @returns The value, or `[value, d, ...]` when `diffN > 0`
 * @throws TypeError if an argument is not a number
 * @throws RangeError if `n`, `m` or `diffN` is not an allowed integer
 *
 * @example
 * sphLegendreP(1, 0, 0) // 0.4886025119029199
 * sphLegendreP(1, 0, 0, 1) // [0.4886025119029199, 0] up to the sign of the zero
 */
export function sphLegendreP(n: number, m: number, theta: number, diffN?: 0): number;
export function sphLegendreP(n: number, m: number, theta: number, diffN: 1 | 2): number[];
export function sphLegendreP(
  n: number,
  m: number,
  theta: number,
  diffN: SphericalDerivativeOrder = 0
): number | number[] {
  const name = 'sphLegendreP';
  integerArgument(name, 'n', n, 0);
  integerArgument(name, 'm', m);
  realArgument(name, 'theta', theta);
  const order = checkDerivativeOrder(name, diffN);
  assertLoopOrder(name, 'n', n, MAX_SPHERICAL_DEGREE);
  let row: number[];
  if (!Number.isFinite(theta)) {
    row = new Array<number>(order + 1).fill(NaN);
  } else if (Math.abs(m) > n) {
    row = new Array<number>(order + 1).fill(0);
  } else {
    const { angle, sign } = foldPolarAngle(theta);
    const cache = new Map<number, number>();
    const at = (k: number): number => {
      const a = Math.abs(k);
      if (a > n) return 0;
      let value = cache.get(a);
      if (value === undefined) {
        value = legendreColumn(n, a, angle)[n - a];
        cache.set(a, value);
      }
      return k < 0 && a % 2 === 1 ? -value : value;
    };
    row = withDerivatives(n, m, sign, order, at);
  }
  return order === 0 ? row[0] : row;
}

/**
 * The tables `[P, P', ...]` for degrees `0..n` and orders `0..m, -m..-1`, each `table[l][j]` with
 * the order of column `j` given by {@link columnOrder}.
 */
function legendreTables(
  name: string,
  n: number,
  m: number,
  theta: number,
  diffN: number
): number[][][] {
  integerArgument(name, 'n', n, 0);
  integerArgument(name, 'm', m, 0);
  realArgument(name, 'theta', theta);
  assertAllocSize(name, [n + 1, 2 * m + 1, diffN + 1]);
  const { angle, sign } = Number.isFinite(theta) ? foldPolarAngle(theta) : { angle: NaN, sign: 1 };
  const columns: Float64Array[] = [];
  for (let k = 0; k <= Math.min(n, m + diffN); k++) columns.push(legendreColumn(n, k, angle));
  const tables = Array.from({ length: diffN + 1 }, () =>
    Array.from({ length: n + 1 }, () => new Array<number>(2 * m + 1).fill(0))
  );
  for (let l = 0; l <= n; l++) {
    const at = (k: number): number => {
      const a = Math.abs(k);
      if (a > l) return 0;
      const value = columns[a][l - a];
      return k < 0 && a % 2 === 1 ? -value : value;
    };
    for (let j = 0; j <= 2 * m; j++) {
      const order = columnOrder(j, m);
      if (Math.abs(order) > l) continue;
      const row = withDerivatives(l, order, sign, diffN, at);
      for (let d = 0; d <= diffN; d++) tables[d][l][j] = row[d];
    }
  }
  return tables;
}

/** The order of column `j` in a table with orders `0, 1, ..., m, -m, ..., -1`. */
function columnOrder(j: number, m: number): number {
  return j <= m ? j : j - (2 * m + 1);
}

/**
 * All spherical Legendre functions of degree `0..n` and order `-m..m` at one angle
 * (`scipy.special.sph_legendre_p_all`).
 *
 * `result[l][k]` holds degree `l`; the orders run `0, 1, ..., m, -m, ..., -1` along the row, as in
 * SciPy, so `result[l].at(-k)` is order `-k`. Entries with `|order| > l` are 0. With `diffN` of 1
 * or 2 the result is the array of such tables for the value and the first `diffN` theta
 * derivatives.
 *
 * @param n - Largest degree, a non-negative integer
 * @param m - Largest order, a non-negative integer
 * @param theta - Polar angle in radians
 * @param diffN - Number of theta derivatives to add (0, 1 or 2; default 0)
 * @returns The table, or `[table, dTable, ...]` when `diffN > 0`
 * @throws TypeError if an argument is not a number
 * @throws RangeError if `n`, `m` or `diffN` is not an allowed integer
 *
 * @example
 * sphLegendrePAll(1, 1, 0)[1] // [0.4886..., 0, 0]
 */
export function sphLegendrePAll(n: number, m: number, theta: number, diffN?: 0): number[][];
export function sphLegendrePAll(n: number, m: number, theta: number, diffN: 1 | 2): number[][][];
export function sphLegendrePAll(
  n: number,
  m: number,
  theta: number,
  diffN: SphericalDerivativeOrder = 0
): number[][] | number[][][] {
  const order = checkDerivativeOrder('sphLegendrePAll', diffN);
  const tables = legendreTables('sphLegendrePAll', n, m, theta, order);
  return order === 0 ? tables[0] : tables;
}

/** Value and derivatives returned by {@link sphHarmYAll} when `diffN > 0`. */
export interface SphericalHarmonicTables {
  /** `values[l][k]`, the harmonics of degree `l` with orders `0..m, -m..-1`. */
  values: Complex[][];
  /** `gradient[l][k] = [dY/dtheta, dY/dphi]`. */
  gradient: [Complex, Complex][][];
  /** `hessian[l][k] = [[Y_tt, Y_tp], [Y_tp, Y_pp]]` with `t = theta`, `p = phi`; only for `diffN = 2`. */
  hessian?: [[Complex, Complex], [Complex, Complex]][][];
}

/**
 * All spherical harmonics `Y_l^k(theta, phi)` of degree `l = 0..n` and order `k = -m..m` at one
 * point (`scipy.special.sph_harm_y_all`), with the Condon–Shortley phase; `theta` is the polar
 * angle and `phi` the azimuth, as in `sphericalHarmonic`.
 *
 * `result[l][k]` holds degree `l`; the orders run `0, 1, ..., m, -m, ..., -1` along the row, as in
 * SciPy, so `result[l].at(-k)` is order `-k`. Entries with `|order| > l` are 0. With `diffN` of 1
 * or 2 the result is an object that also holds the gradient and the Hessian in `(theta, phi)`.
 *
 * @param n - Largest degree, a non-negative integer
 * @param m - Largest order, a non-negative integer
 * @param theta - Polar angle in radians
 * @param phi - Azimuth in radians
 * @param diffN - Number of derivatives to add (0, 1 or 2; default 0)
 * @returns The table of values, or a {@link SphericalHarmonicTables} when `diffN > 0`
 * @throws TypeError if an argument is not a number
 * @throws RangeError if `n`, `m` or `diffN` is not an allowed integer
 *
 * @example
 * sphHarmYAll(1, 1, Math.PI / 2, 0)[1].at(-1) // Y_1^-1 = 0.34549414947133555
 */
export function sphHarmYAll(
  n: number,
  m: number,
  theta: number,
  phi: number,
  diffN?: 0
): Complex[][];
export function sphHarmYAll(
  n: number,
  m: number,
  theta: number,
  phi: number,
  diffN: 1 | 2
): SphericalHarmonicTables;
export function sphHarmYAll(
  n: number,
  m: number,
  theta: number,
  phi: number,
  diffN: SphericalDerivativeOrder = 0
): Complex[][] | SphericalHarmonicTables {
  const name = 'sphHarmYAll';
  const count = checkDerivativeOrder(name, diffN);
  realArgument(name, 'phi', phi);
  const tables = legendreTables(name, n, m, theta, count);
  const phases = Array.from({ length: 2 * m + 1 }, (_, j) => {
    const k = columnOrder(j, m);
    return { k, c: Math.cos(k * phi), s: Math.sin(k * phi) };
  });
  // The entry `amplitude * (i k)^power * exp(i k phi)`: phi derivatives multiply by i k.
  const term = (amplitude: number, j: number, power: 0 | 1 | 2): Complex => {
    const { k, c, s } = phases[j];
    if (power === 0) return new Complex(amplitude * c, amplitude * s);
    if (power === 1) return new Complex(-amplitude * k * s, amplitude * k * c);
    return new Complex(-amplitude * k * k * c, -amplitude * k * k * s);
  };
  const map = <T>(entry: (l: number, j: number) => T): T[][] =>
    tables[0].map((row, l) => row.map((_, j) => entry(l, j)));
  const values = map((l, j) => term(tables[0][l][j], j, 0));
  if (count === 0) return values;
  const gradient = map((l, j): [Complex, Complex] => [
    term(tables[1][l][j], j, 0),
    term(tables[0][l][j], j, 1),
  ]);
  if (count === 1) return { values, gradient };
  const hessian = map((l, j): [[Complex, Complex], [Complex, Complex]] => {
    const mixed = term(tables[1][l][j], j, 1);
    return [
      [term(tables[2][l][j], j, 0), mixed],
      [mixed, term(tables[0][l][j], j, 2)],
    ];
  });
  return { values, gradient, hessian };
}

/** `ln C(a, b)` for real `a >= b >= 0`. */
function logBinomial(a: number, b: number): number {
  return _lgamma(a + 1) - _lgamma(b + 1) - _lgamma(a - b + 1);
}

/**
 * Wigner's small d-matrix `<j m1| exp(-i theta J_y) |j m2>` from one Jacobi polynomial, whose
 * degree `k = min(j +- m1, j +- m2)` makes both Jacobi parameters non-negative.
 */
function smallWignerD(j: number, m1: number, m2: number, theta: number): number {
  const k = Math.min(j + m2, j - m2, j + m1, j - m1);
  let a: number;
  let flip = false;
  if (k === j + m2) {
    a = m1 - m2;
    flip = true;
  } else if (k === j - m2) {
    a = m2 - m1;
  } else if (k === j + m1) {
    a = m2 - m1;
  } else {
    a = m1 - m2;
    flip = true;
  }
  const b = 2 * (j - k) - a;
  const p = jacobiP(k, a, b, Math.cos(theta));
  if (p === 0) return 0;
  const s = Math.sin(theta / 2);
  const c = Math.cos(theta / 2);
  if ((a > 0 && s === 0) || (b > 0 && c === 0)) return 0;
  const logSize =
    (logBinomial(2 * j - k, k + a) - logBinomial(k + b, b)) / 2 +
    (a > 0 ? a * Math.log(Math.abs(s)) : 0) +
    (b > 0 ? b * Math.log(Math.abs(c)) : 0) +
    Math.log(Math.abs(p));
  let negative = p < 0;
  if (flip && a % 2 !== 0) negative = !negative;
  if (s < 0 && a % 2 !== 0) negative = !negative;
  if (c < 0 && b % 2 !== 0) negative = !negative;
  const size = Math.exp(logSize);
  return negative ? -size : size;
}

/**
 * Wigner D-function (Wolfram `WignerD`): the matrix element of a rotation with the Euler angles
 * `psi, theta, phi` in the representation of spin `j`.
 *
 * The Wolfram phase convention applies:
 * `WignerD([j, m1, m2], psi, theta, phi) = exp(i m1 psi + i m2 phi) WignerD([j, m1, m2], theta)`
 * and `WignerD([j, m1, m2], theta) = (-1)^(m1 - m2) d^j_{m1 m2}(theta)`, where `d` is the small
 * d-matrix of the physics literature (Sakurai, Varshalovich, `sympy.physics.quantum.spin`). So
 * `WignerD([l, 0, m], theta, phi) = sqrt(4 pi / (2l + 1)) Y_l^m(theta, phi)`, and the physics
 * matrix `D^j_{m1 m2}(alpha, beta, gamma) = exp(-i m1 alpha) d exp(-i m2 gamma)` is
 * `WignerD([j, m1, m2], -alpha, -beta, -gamma)`.
 *
 * Call it with one angle (`theta`, real result), two angles (`theta, phi`) or three.
 *
 * @param indices - `[j, m1, m2]`: `j` a non-negative integer or half-integer; `j - m1` and
 *   `j - m2` integers. The value is 0 when `|m1| > j` or `|m2| > j`.
 * @param angles - `theta`, or `theta, phi`, or `psi, theta, phi`, in radians
 * @returns A number for one angle, a `Complex` for two or three
 * @throws TypeError if `indices` is not a triple of numbers or an angle is not a number
 * @throws RangeError if the indices do not belong to one spin representation
 *
 * @example
 * WignerD([0.5, 0.5, 0.5], Math.PI) // cos(pi/2), about 6e-17
 * WignerD([1, 0, 1], 0, Math.PI / 2, 0) // -0.7071067811865476 + 0i
 */
export function WignerD(indices: readonly [number, number, number], theta: number): number;
export function WignerD(
  indices: readonly [number, number, number],
  theta: number,
  phi: number
): Complex;
export function WignerD(
  indices: readonly [number, number, number],
  psi: number,
  theta: number,
  phi: number
): Complex;
export function WignerD(
  indices: readonly [number, number, number],
  ...angles: number[]
): number | Complex {
  const name = 'WignerD';
  if (!Array.isArray(indices) || indices.length !== 3) {
    throw new TypeError(`${name}: the first argument must be the triple [j, m1, m2]`);
  }
  if (angles.length < 1 || angles.length > 3) {
    throw new TypeError(`${name}: expected 1 to 3 angles, got ${angles.length}`);
  }
  const [j, m1, m2] = indices.map((v, i) => realArgument(name, ['j', 'm1', 'm2'][i], v));
  angles.forEach((v, i) => realArgument(name, `angle ${i + 1}`, v));
  if (!Number.isInteger(2 * j) || j < 0) {
    throw new RangeError(`${name}: j must be a non-negative integer or half-integer, got ${j}`);
  }
  if (!Number.isInteger(j - m1) || !Number.isInteger(j - m2)) {
    throw new RangeError(
      `${name}: j - m1 and j - m2 must be integers (j=${j}, m1=${m1}, m2=${m2})`
    );
  }
  assertLoopOrder(name, 'j', j, MAX_SPHERICAL_DEGREE);
  const psi = angles.length === 3 ? angles[0] : 0;
  const theta = angles.length === 3 ? angles[1] : angles[0];
  const phi = angles.length === 1 ? 0 : angles[angles.length - 1];
  let size: number;
  if (!angles.every(Number.isFinite)) size = NaN;
  else if (Math.abs(m1) > j || Math.abs(m2) > j) size = 0;
  else size = 0 + smallWignerD(j, m1, m2, theta) * (Math.abs(m1 - m2) % 2 === 1 ? -1 : 1);
  if (angles.length === 1) return size;
  const arg = m1 * psi + m2 * phi;
  return new Complex(size * Math.cos(arg), size * Math.sin(arg));
}
