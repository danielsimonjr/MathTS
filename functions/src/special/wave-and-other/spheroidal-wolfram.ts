/**
 * Spheroidal functions in the Wolfram Language convention (#1632): `SpheroidalPS`, `SpheroidalQS`,
 * `SpheroidalS1`, `SpheroidalS2`, their derivatives, `SpheroidalRadialFactor` and
 * `SpheroidalJoiningFactor`. The definitions are those of DLMF chapter 30 (Meixner–Schäfke):
 *
 * - Differential equation: `((1 - z^2) w')' + (lambda + g^2 (1 - z^2) - m^2 / (1 - z^2)) w = 0`.
 * - `PS_{n,m}(g, x)` on `[-1, 1]` has the norm of the Ferrers function `P_n^m(x)`:
 *   `integral PS^2 = 2/(2n+1) (n+m)!/(n-m)!`; at `g = 0` it is `P_n^m(x)` with the
 *   Condon–Shortley phase.
 * - `QS_{n,m}(g, x)` on `(-1, 1)` has the opposite parity and the Wronskian of DLMF 30.5.4; at
 *   `g = 0` it is the Ferrers function `Q_n^m(x)`.
 * - `S1` and `S2` on `(1, inf)` behave like the spherical Bessel functions `j_n(g z)` and
 *   `y_n(g z)` for large `z`. They equal the radial functions `pro_rad1` and `pro_rad2` of SciPy.
 *
 * The argument order is `(n, m, gamma, z)`, as in the Wolfram Language. The older functions
 * `spheroidalAngular(m, n, c, eta)` and `spheroidalRadial` of `spheroidal.ts` use another order and
 * another normalisation.
 *
 * Method: the expansion coefficients in associated Legendre functions are an eigenvector of a
 * symmetric tridiagonal matrix, computed with full relative accuracy of each coefficient by a
 * twisted factorisation. `QS` and `S2` near `z = 1` continue the differential equation by Taylor
 * steps in the direction in which the wanted solution grows.
 *
 * The normalisation factors lose about `gamma` digits / 2.3 to cancellation when `gamma` is large
 * and `n - m` is small; when fewer than about 7 correct digits would remain, a function throws a
 * RangeError instead of returning them.
 *
 * @packageDocumentation
 */

import { type Complex, isComplex } from '@danielsimonjr/mathts-core';
import { _lgamma } from '@danielsimonjr/mathts-core/special';
import { symTridiagEigenvalue } from '../../numeric/matrix-numerics/tridiagonal-eigen.js';
import { integerArgument, realArgument } from '../broadcast-kernel.js';
import { sphericalBesselJ, sphericalBesselY } from '../bessel/spherical-bessel.js';

/** Largest degree and largest `|gamma|`: the tridiagonal matrix has about `(n + |gamma|) / 2` rows. */
const MAX_DEGREE = 1000;
const MAX_GAMMA = 1000;

/** Largest accepted loss: relative error of a cancelling sum, `eps * sum |t| / |sum t|`. */
const MAX_RELATIVE_LOSS = 1e-8;

/** The eigenfunction data of one `(n, m, gamma^2)` with `m >= 0`. */
interface SpheroidalMode {
  n: number;
  m: number;
  gamma2: number;
  lambda: number;
  /** Degrees `l = m + p, m + p + 2, ...` of the expansion. */
  degrees: number[];
  /** Coefficients in the orthonormal Legendre functions; the norm is 1. */
  coefficients: number[];
}

/** `ln` of the norm of the Ferrers function: `sqrt(2/(2l+1) (l+m)!/(l-m)!)`. */
function logNorm(l: number, m: number): number {
  return (Math.log(2 / (2 * l + 1)) + _lgamma(l + m + 1) - _lgamma(l - m + 1)) / 2;
}

/** The sum of the terms; throws when cancellation leaves too few correct digits. */
function guardedSum(name: string, terms: readonly number[]): number {
  let sum = 0;
  let size = 0;
  for (const t of terms) {
    sum += t;
    size += Math.abs(t);
  }
  if (size * Number.EPSILON > MAX_RELATIVE_LOSS * Math.abs(sum)) {
    throw new RangeError(`${name}: gamma is too large for a result with 7 correct digits`);
  }
  return sum;
}

/** Eigenvector of the symmetric tridiagonal matrix for `lambda`, with refined `lambda`. */
function twistedEigenvector(
  diag: readonly number[],
  off: readonly number[],
  start: number
): { lambda: number; vector: number[] } {
  const N = diag.length;
  let lambda = start;
  let vector: number[] = [];
  for (let round = 0; round < 3; round++) {
    const down = new Array<number>(N);
    const up = new Array<number>(N);
    const pivot = (v: number): number => (v === 0 ? 1e-300 : v);
    down[0] = diag[0] - lambda;
    for (let i = 1; i < N; i++) down[i] = diag[i] - lambda - off[i - 1] ** 2 / pivot(down[i - 1]);
    up[N - 1] = diag[N - 1] - lambda;
    for (let i = N - 2; i >= 0; i--) up[i] = diag[i] - lambda - off[i] ** 2 / pivot(up[i + 1]);
    let twist = 0;
    let residual = Infinity;
    for (let i = 0; i < N; i++) {
      const g = down[i] + up[i] - (diag[i] - lambda);
      if (Math.abs(g) < Math.abs(residual)) {
        residual = g;
        twist = i;
      }
    }
    vector = new Array<number>(N).fill(0);
    vector[twist] = 1;
    for (let i = twist - 1; i >= 0; i--) vector[i] = (-off[i] * vector[i + 1]) / pivot(down[i]);
    for (let i = twist + 1; i < N; i++) vector[i] = (-off[i - 1] * vector[i - 1]) / pivot(up[i]);
    const norm2 = vector.reduce((s, v) => s + v * v, 0);
    const step = residual / norm2;
    const norm = Math.sqrt(norm2);
    vector = vector.map((v) => v / norm);
    lambda += step;
    if (Math.abs(step) <= Number.EPSILON * Math.abs(lambda)) break;
  }
  return { lambda, vector };
}

/** `sqrt((l^2 - m^2) / (4 l^2 - 1))`: `x p_l = a(l+1) p_{l+1} + a(l) p_{l-1}` (orthonormal). */
function coupling(l: number, m: number): number {
  return Math.sqrt(((l - m) * (l + m)) / ((2 * l - 1) * (2 * l + 1)));
}

function solveMode(n: number, m: number, gamma2: number): SpheroidalMode {
  const count = Math.ceil((n - m) / 2 + Math.sqrt(Math.abs(gamma2)) + 30);
  const degrees = Array.from({ length: count }, (_, i) => m + ((n - m) % 2) + 2 * i);
  const diag = degrees.map(
    (l) => l * (l + 1) - gamma2 * (1 - coupling(l, m) ** 2 - coupling(l + 1, m) ** 2)
  );
  const off = degrees.slice(0, -1).map((l) => gamma2 * coupling(l + 1, m) * coupling(l + 2, m));
  const index = Math.floor((n - m) / 2);
  const { lambda, vector } = twistedEigenvector(diag, off, symTridiagEigenvalue(diag, off, index));
  const mode: SpheroidalMode = { n, m, gamma2, lambda, degrees, coefficients: vector };
  // PS has the sign of P_n^m: compare the value (slope for odd n - m) at 0 for gamma^2 >= 0, and
  // the behaviour at 1 for gamma^2 < 0. Neither can vanish, and each is large in its case.
  let negative: boolean;
  if (gamma2 >= 0) {
    const { value, slope } = legendreSeries(mode, 0);
    const reference = legendreSeries({ ...mode, degrees: [n], coefficients: [1] }, 0);
    negative = (n - m) % 2 === 0 ? value * reference.value < 0 : slope * reference.slope < 0;
  } else {
    const base = logNorm(n, m);
    const atOne = degrees.reduce(
      (sum, l, i) => sum + vector[i] * (2 * l + 1) * Math.exp(logNorm(l, m) - base),
      0
    );
    negative = atOne < 0;
  }
  if (negative) mode.coefficients = vector.map((v) => -v);
  return mode;
}

/**
 * `v(x)` and `v'(x)` with `PS(x) = |1 - x^2|^(m/2) v(x)`, divided by the norm of `P_n^m`, together
 * with the size of the terms and whether the terms had become negligible. The formula holds for every real `x`; for `x > 1` it gives the
 * function with the factor `(x^2 - 1)^(m/2)` and the sign of the Ferrers function.
 */
function legendreSeries(
  mode: SpheroidalMode,
  x: number
): { value: number; slope: number; size: number; converged: boolean } {
  const { m, degrees, coefficients } = mode;
  let start = 0.5;
  for (let k = 1; k <= m; k++) start *= (2 * k + 1) / (2 * k);
  // sqrt((2m+1)!! / (2 (2m)!!)) with the Condon-Shortley sign.
  let current = Math.sqrt(start) * (m % 2 === 0 ? 1 : -1);
  let dCurrent = 0;
  let previous = 0;
  let dPrevious = 0;
  let value = 0;
  let slope = 0;
  let size = 0;
  let converged = false;
  let index = 0;
  const last = degrees[degrees.length - 1];
  for (let l = m; l <= last; l++) {
    if (l === degrees[index]) {
      const term = coefficients[index] * current;
      if (!Number.isFinite(term)) break;
      value += term;
      slope += coefficients[index] * dCurrent;
      size += Math.abs(term);
      index++;
      // Beyond the degree n the terms decrease super-exponentially once l > gamma x.
      if (l > mode.n && l > Math.sqrt(Math.abs(mode.gamma2)) * Math.abs(x) * 2 && size > 0) {
        if (Math.abs(term) < 1e-22 * size && index > 2) {
          converged = true;
          break;
        }
      }
    }
    const a = coupling(l + 1, m);
    const b = coupling(l, m);
    const next = (x * current - b * previous) / a;
    const dNext = (x * dCurrent + current - b * dPrevious) / a;
    previous = current;
    dPrevious = dCurrent;
    current = next;
    dCurrent = dNext;
  }
  return { value, slope, size, converged };
}

/** The factors `A_n^m` (`order = m`) and `A_n^-m` (`order = -m`) of DLMF 30.11.4. */
function radialFactor(name: string, mode: SpheroidalMode, negativeOrder: boolean): number {
  const { m, degrees, coefficients } = mode;
  const base = logNorm(mode.n, m);
  // (-1)^k a^m_{n,k} = c_l N_n / N_l and (-1)^k a^-m_{n,k} = c_l (N_l / N_n) (2l+1)/(2n+1)
  return guardedSum(
    name,
    degrees.map((l, i) => {
      const log = logNorm(l, m) - base;
      return negativeOrder
        ? (coefficients[i] * Math.exp(log) * (2 * l + 1)) / (2 * mode.n + 1)
        : coefficients[i] * Math.exp(-log);
    })
  );
}

/** The error for a point where no method keeps enough digits or an intermediate value overflows. */
function inaccurate(name: string, { n, m, gamma2 }: SpheroidalMode): RangeError {
  return new RangeError(`${name}: no accurate value for n=${n}, |m|=${m}, gamma^2=${gamma2}`);
}

/** Return the pair, or throw when an overflow made it NaN or the value infinite. */
function finiteOrThrow(
  name: string,
  mode: SpheroidalMode,
  pair: { f: number; df: number }
): { f: number; df: number } {
  if (!Number.isFinite(pair.f) || Number.isNaN(pair.df)) throw inaccurate(name, mode);
  return pair;
}

/**
 * Multiply `v`, `v'` by `|1 - x^2|^(m/2)`: the function and its derivative at `x`. At `x = +-1` the
 * derivative is one-sided: from inside `(-1, 1)`, or from outside when `outside` is true.
 */
function applyPrefactor(
  m: number,
  x: number,
  v: number,
  dv: number,
  outside = false
): { f: number; df: number } {
  if (m === 0) return { f: v, df: dv };
  const s2 = (1 - x) * (1 + x);
  if (s2 === 0) {
    const side = outside ? x : -x;
    const df = m === 1 ? Math.sign(side * v) * Infinity : m === 2 ? 2 * side * v : 0;
    return { f: 0, df };
  }
  const power = Math.pow(Math.abs(s2), m / 2);
  return { f: power * v, df: power * (dv - (m * x * v) / s2) };
}

/**
 * Continue `v` from `(x0, v0, dv0)` to `x1` by Taylor steps for
 * `(1 - x^2) v'' - 2 (m+1) x v' + (lambda - m(m+1) + g^2 (1 - x^2)) v = 0`. The interval must not
 * contain `+-1`.
 */
function continueSolution(
  mode: SpheroidalMode,
  x0: number,
  v0: number,
  dv0: number,
  x1: number
): { v: number; dv: number } {
  const { m, gamma2, lambda } = mode;
  const mu = lambda - m * (m + 1) + gamma2;
  // A bound of the local growth rate, so that each step has a fixed number of digits to resolve.
  const rate = Math.sqrt(Math.abs(gamma2)) + Math.sqrt(Math.abs(mu));
  let x = x0;
  let v = v0;
  let dv = dv0;
  while (x !== x1) {
    const room = Math.min(Math.abs(1 - x), Math.abs(1 + x));
    const s2 = Math.abs((1 - x) * (1 + x));
    const limit = Math.min(
      (0.4 * room) / (1 + m / 50),
      (1.5 * Math.sqrt(s2)) / rate,
      1.5 / Math.max(1e-300, Math.sqrt(Math.abs(gamma2)))
    );
    const h = Math.abs(x1 - x) <= limit ? x1 - x : Math.sign(x1 - x) * limit;
    const lead = (1 - x) * (1 + x);
    // t[k] = c_k h^k: the coefficients alone overflow for a small step.
    const t = [v, dv * h];
    let sum = t[0] + t[1];
    let slope = t[1];
    for (let k = 0; k < 400; k++) {
      const back1 = k >= 1 ? t[k - 1] : 0;
      const back2 = k >= 2 ? t[k - 2] : 0;
      const next =
        (2 * (k + 1) * (k + m + 1) * x * h * t[k + 1] +
          h *
            h *
            ((k * (k - 1) + 2 * (m + 1) * k - mu + gamma2 * x * x) * t[k] +
              gamma2 * h * (2 * x * back1 + h * back2))) /
        (lead * (k + 2) * (k + 1));
      t.push(next);
      sum += next;
      slope += (k + 2) * next;
      const small = 1e-18 * (Math.abs(sum) + Math.abs(slope));
      if (k > 4 && (k + 2) * Math.abs(next) <= small && (k + 1) * Math.abs(t[k + 1]) <= small)
        break;
    }
    v = sum;
    dv = slope / h;
    x = h === x1 - x ? x1 : x + h;
  }
  return { v, dv };
}

// =============================================================================
// Arguments
// =============================================================================

interface SpheroidalCall {
  /** `|m|`. */
  order: number;
  negativeOrder: boolean;
  gamma: number;
  mode: SpheroidalMode | null;
}

/** Validate `(n, m, gamma)` and solve the eigenproblem; `mode` is null when `gamma` is NaN. */
function prepare(
  name: string,
  n: number,
  m: number,
  gamma: number | Complex,
  allowImaginary: boolean
): SpheroidalCall {
  integerArgument(name, 'n', n, 0);
  integerArgument(name, 'm', m);
  const order = Math.abs(m);
  if (order > n) throw new RangeError(`${name}: |m| must be <= n, got n=${n}, m=${m}`);
  if (n > MAX_DEGREE) throw new RangeError(`${name}: n must be <= ${MAX_DEGREE}, got ${n}`);
  let value: number;
  let gamma2: number;
  if (isComplex(gamma)) {
    if (!allowImaginary && gamma.im !== 0) {
      throw new RangeError(`${name}: gamma must be real`);
    }
    if (gamma.re !== 0 && gamma.im !== 0) {
      throw new RangeError(`${name}: gamma must be real or purely imaginary`);
    }
    value = gamma.im === 0 ? gamma.re : gamma.im;
    gamma2 = gamma.im === 0 ? value * value : -value * value;
  } else {
    value = realArgument(name, 'gamma', gamma);
    gamma2 = value * value;
  }
  if (Number.isNaN(value)) return { order, negativeOrder: m < 0, gamma: NaN, mode: null };
  if (Math.abs(value) > MAX_GAMMA) {
    throw new RangeError(`${name}: |gamma| must be <= ${MAX_GAMMA}, got ${value}`);
  }
  return { order, negativeOrder: m < 0, gamma: value, mode: solveMode(n, order, gamma2) };
}

/** `(-1)^m (n-m)!/(n+m)!`, the factor from order `m` to order `-m` on `(-1, 1)`. */
function negativeOrderFactor(n: number, m: number): number {
  return (m % 2 === 0 ? 1 : -1) * Math.exp(_lgamma(n - m + 1) - _lgamma(n + m + 1));
}

// =============================================================================
// Angular functions
// =============================================================================

function angularPS(
  name: string,
  n: number,
  m: number,
  gamma: number | Complex,
  x: number
): { f: number; df: number } {
  realArgument(name, 'z', x);
  const { order, negativeOrder, mode } = prepare(name, n, m, gamma, true);
  if (mode === null || Number.isNaN(x)) return { f: NaN, df: NaN };
  if (Math.abs(x) > 1) throw new RangeError(`${name}: z must lie in [-1, 1], got ${x}`);
  const norm = Math.exp(logNorm(n, order)) * (negativeOrder ? negativeOrderFactor(n, order) : 1);
  const { value, slope } = legendreSeries(mode, x);
  return finiteOrThrow(name, mode, applyPrefactor(order, x, norm * value, norm * slope));
}

function angularQS(
  name: string,
  n: number,
  m: number,
  gamma: number | Complex,
  x: number
): { f: number; df: number } {
  realArgument(name, 'z', x);
  const { order, negativeOrder, mode } = prepare(name, n, m, gamma, true);
  if (mode === null || Number.isNaN(x)) return { f: NaN, df: NaN };
  if (Math.abs(x) >= 1) throw new RangeError(`${name}: z must lie in (-1, 1), got ${x}`);
  // DLMF 30.5.4: PS QS' - PS' QS = (n+m)!/(n-m)! A^m A^-m / (1 - x^2).
  const log = _lgamma(n + order + 1) - _lgamma(n - order + 1) - logNorm(n, order);
  const wronskian =
    Math.exp(log) * radialFactor(name, mode, false) * radialFactor(name, mode, true);
  const { value, slope } = legendreSeries(mode, 0);
  const even = (n - order) % 2 === 0;
  const start = even ? { v: 0, dv: wronskian / value } : { v: -wronskian / slope, dv: 0 };
  const { v, dv } = continueSolution(mode, 0, start.v, start.dv, x);
  const factor = negativeOrder ? negativeOrderFactor(n, order) : 1;
  return finiteOrThrow(name, mode, applyPrefactor(order, x, factor * v, factor * dv));
}

/**
 * Angular spheroidal function of the first kind `PS_{n,m}(gamma, z)` (Wolfram
 * `SpheroidalPS[n, m, gamma, z]`, DLMF §30.4) for integers `0 <= |m| <= n` and real `z` in
 * `[-1, 1]`.
 *
 * `gamma` is real (prolate) or a purely imaginary `Complex` (oblate). `gamma = 0` gives the Ferrers
 * function `P_n^m(z)`. The order `-m` is `(-1)^m (n-m)!/(n+m)!` times the order `m`.
 *
 * @param n - Degree, an integer in `[0, 1000]`
 * @param m - Order, an integer with `|m| <= n`
 * @param gamma - Spheroidicity, `|gamma| <= 1000`
 * @param z - Real argument in `[-1, 1]`
 * @returns The value
 * @throws TypeError if an argument has a wrong type
 * @throws RangeError if an argument is out of its range
 *
 * @example
 * SpheroidalPS(2, 0, 0, 0.5) // -0.125
 */
export function SpheroidalPS(n: number, m: number, gamma: number | Complex, z: number): number {
  return angularPS('SpheroidalPS', n, m, gamma, z).f;
}

/**
 * Derivative with respect to `z` of {@link SpheroidalPS} (Wolfram `SpheroidalPSPrime`). For
 * `|m| = 1` it is infinite at `z = +-1`.
 *
 * @param n - Degree, an integer in `[0, 1000]`
 * @param m - Order, an integer with `|m| <= n`
 * @param gamma - Spheroidicity (real, or a purely imaginary `Complex`), `|gamma| <= 1000`
 * @param z - Real argument in `[-1, 1]`
 * @returns The derivative
 * @throws TypeError if an argument has a wrong type
 * @throws RangeError if an argument is out of its range
 *
 * @example
 * SpheroidalPSPrime(2, 0, 0, 0.5) // 1.5
 */
export function SpheroidalPSPrime(
  n: number,
  m: number,
  gamma: number | Complex,
  z: number
): number {
  return angularPS('SpheroidalPSPrime', n, m, gamma, z).df;
}

/**
 * Angular spheroidal function of the second kind `QS_{n,m}(gamma, z)` (Wolfram
 * `SpheroidalQS[n, m, gamma, z]`, DLMF §30.5) for integers `0 <= |m| <= n` and real `z` in
 * `(-1, 1)`. `gamma = 0` gives the Ferrers function `Q_n^m(z)`.
 *
 * @param n - Degree, an integer in `[0, 1000]`
 * @param m - Order, an integer with `|m| <= n`
 * @param gamma - Spheroidicity (real, or a purely imaginary `Complex`), `|gamma| <= 1000`
 * @param z - Real argument in `(-1, 1)`
 * @returns The value
 * @throws TypeError if an argument has a wrong type
 * @throws RangeError if an argument is out of its range, or `gamma` is too large for an accurate
 *   normalisation (see the module header)
 *
 * @example
 * SpheroidalQS(0, 0, 0, 0.5) // 0.5493061443340549 (= atanh(1/2))
 */
export function SpheroidalQS(n: number, m: number, gamma: number | Complex, z: number): number {
  return angularQS('SpheroidalQS', n, m, gamma, z).f;
}

/**
 * Derivative with respect to `z` of {@link SpheroidalQS} (Wolfram `SpheroidalQSPrime`).
 *
 * @param n - Degree, an integer in `[0, 1000]`
 * @param m - Order, an integer with `|m| <= n`
 * @param gamma - Spheroidicity (real, or a purely imaginary `Complex`), `|gamma| <= 1000`
 * @param z - Real argument in `(-1, 1)`
 * @returns The derivative
 * @throws TypeError if an argument has a wrong type
 * @throws RangeError as {@link SpheroidalQS}
 *
 * @example
 * SpheroidalQSPrime(0, 0, 0, 0.5) // 1.3333333333333333
 */
export function SpheroidalQSPrime(
  n: number,
  m: number,
  gamma: number | Complex,
  z: number
): number {
  return angularQS('SpheroidalQSPrime', n, m, gamma, z).df;
}

/**
 * Spheroidal radial factor (Wolfram `SpheroidalRadialFactor[n, m, gamma]`): the normalisation
 * `A_n^m(gamma^2) = sum_k (-1)^k a^m_{n,k}(gamma^2)` of DLMF 30.11.4. The expansion of the radial
 * functions `S1` and `S2` in spherical Bessel functions divides by the factor of order `-m`.
 *
 * @param n - Degree, an integer in `[0, 1000]`
 * @param m - Order, an integer with `|m| <= n`; a negative order gives `A_n^-|m|`
 * @param gamma - Spheroidicity (real, or a purely imaginary `Complex`), `|gamma| <= 1000`
 * @returns The factor; 1 at `gamma = 0`
 * @throws TypeError if an argument has a wrong type
 * @throws RangeError as {@link SpheroidalQS}
 *
 * @example
 * SpheroidalRadialFactor(3, 1, 0) // 1
 */
export function SpheroidalRadialFactor(n: number, m: number, gamma: number | Complex): number {
  const name = 'SpheroidalRadialFactor';
  const { negativeOrder, mode } = prepare(name, n, m, gamma, true);
  return mode === null ? NaN : radialFactor(name, mode, negativeOrder);
}

// =============================================================================
// Radial functions
// =============================================================================

/** `(-1)^k a^-m_{n,k} / A^-m` for the degrees of the mode, without the sign `(-1)^k`. */
function radialCoefficients(name: string, mode: SpheroidalMode): number[] {
  const base = logNorm(mode.n, mode.m);
  const factor = radialFactor(name, mode, true) * (2 * mode.n + 1);
  return mode.degrees.map(
    (l, i) => (mode.coefficients[i] * (2 * l + 1) * Math.exp(logNorm(l, mode.m) - base)) / factor
  );
}

/** A number as its sign and the logarithm of its size. */
interface SignedLog {
  sign: number;
  log: number;
}

/** `value * s` without an intermediate underflow of `s`. */
function timesSignedLog(value: number, s: SignedLog): number {
  const half = Math.exp(s.log / 2);
  return s.sign * (value * half) * half;
}

/**
 * `K_n^m(gamma)` of DLMF 30.11.9–30.11.10 for `gamma >= 0`, from the lowest coefficient of the
 * expansion and the value (or slope) of `PS` at 0. The result is null when that coefficient
 * underflows.
 */
function joiningFactor(name: string, mode: SpheroidalMode, gamma: number): SignedLog | null {
  const { n, m } = mode;
  const lowest = radialCoefficients(name, mode)[0];
  if (Math.abs(lowest) < 1e-290) return null;
  const parity = (n - m) % 2;
  const { value, slope } = legendreSeries(mode, 0);
  const atZero = parity === 0 ? value : slope;
  // gamma^l / (2l + 1)!! with l = m + parity.
  let log = Math.log(Math.abs(lowest / atZero)) - logNorm(n, m);
  for (let l = 1; l <= m + parity; l++) log += Math.log(gamma / (2 * l + 1));
  // a = (-1)^k c with k = (l - n) / 2, times (-1)^m from the Ferrers sign.
  const sign = ((n - m - parity) / 2 + m) % 2 === 0 ? 1 : -1;
  return { sign: sign * Math.sign(lowest / atZero), log };
}

/** A value and derivative with an estimate of the relative rounding error. */
interface Estimate {
  f: number;
  df: number;
  loss: number;
}

/** The spherical Bessel expansion (DLMF 30.11.3) of `S1` or `S2` at `z > 1`, `gamma > 0`. */
function besselSeries(
  mode: SpheroidalMode,
  weights: readonly number[],
  gamma: number,
  z: number,
  second: boolean
): Estimate {
  const { m, n, degrees } = mode;
  const x = gamma * z;
  const last = degrees[degrees.length - 1];
  // y_l by the forward recurrence, which is stable; j_l from the library.
  const y: number[] = [-Math.cos(x) / x];
  if (second) {
    y.push((-Math.cos(x) / x - Math.sin(x)) / x);
    for (let l = 1; l <= last; l++) y.push(((2 * l + 1) / x) * y[l] - y[l - 1]);
  }
  const at = (l: number): number => (second ? y[l] : sphericalBesselJ(l, x));
  let sum = 0;
  let slope = 0;
  let size = 0;
  let slopeSize = 0;
  let tail = 1;
  for (let i = 0; i < degrees.length; i++) {
    const l = degrees[i];
    const bessel = at(l);
    const above = at(l + 1);
    const weight = weights[i] * (((l - n) / 2) % 2 === 0 ? 1 : -1);
    const term = weight * bessel;
    const dTerm = weight * ((l / x) * bessel - above) * gamma;
    if (!Number.isFinite(term) || !Number.isFinite(dTerm)) break;
    sum += term;
    slope += dTerm;
    size += Math.abs(term);
    slopeSize += Math.abs(dTerm);
    tail = Math.max(
      size === 0 ? 0 : Math.abs(term) / size,
      slopeSize === 0 ? 0 : Math.abs(dTerm) / slopeSize
    );
    if (l > n && l > x / 2 && tail < 1e-18) break;
  }
  // The derivative and the value do not vanish together, so the scale of both measures the loss.
  const loss =
    (Number.EPSILON + tail) * Math.min(size / Math.abs(sum), slopeSize / Math.abs(slope));
  // (1 - z^-2)^(m/2) and its logarithmic derivative m / (z (z^2 - 1)).
  const s2 = (z - 1) * (z + 1);
  const prefactor = Math.pow(s2 / (z * z), m / 2);
  return {
    f: prefactor * sum,
    df: prefactor * (slope + (m === 0 ? 0 : (m * sum) / (z * s2))),
    loss,
  };
}

function radialS1(name: string, call: SpheroidalCall, z: number): { f: number; df: number } {
  const { mode, order: m } = call;
  if (mode === null || Number.isNaN(z)) return { f: NaN, df: NaN };
  const { n } = mode;
  if (call.gamma === 0) return { f: n === 0 ? 1 : 0, df: 0 };
  if (z === Infinity) return { f: 0, df: 0 };
  const gamma = Math.abs(call.gamma);
  const parity = call.gamma < 0 && n % 2 === 1 ? -1 : 1;
  // Near z = 1 the continuation of PS is better conditioned than the Bessel series.
  let viaPS: Estimate = { f: NaN, df: NaN, loss: Infinity };
  const joining = joiningFactor(name, mode, gamma);
  if (joining !== null) {
    const { value, slope, size, converged } = legendreSeries(mode, z);
    const s2 = (z - 1) * (z + 1);
    // The factor (z^2 - 1)^(m/2) joins the logarithm: apart, one can overflow and one underflow.
    const scale: SignedLog = {
      sign: joining.sign * parity * (m % 2 === 0 ? 1 : -1),
      log: joining.log + logNorm(n, m) + (m === 0 || z === 1 ? 0 : (m / 2) * Math.log(s2)),
    };
    const { f, df } =
      z === 1
        ? applyPrefactor(m, z, timesSignedLog(value, scale), timesSignedLog(slope, scale), true)
        : {
            f: timesSignedLog(value, scale),
            df: timesSignedLog(slope + (m * z * value) / s2, scale),
          };
    const loss = converged ? (Number.EPSILON * size) / Math.abs(value) : Infinity;
    viaPS = { f, df, loss: Number.isFinite(value) ? loss : Infinity };
  }
  let best = viaPS;
  if (z > 1 && !(viaPS.loss < 4 * Number.EPSILON)) {
    const series = besselSeries(mode, radialCoefficients(name, mode), gamma, z, false);
    if (series.loss < viaPS.loss) {
      best = { f: parity * series.f, df: parity * series.df, loss: series.loss };
    }
  }
  if (!(best.loss < MAX_RELATIVE_LOSS)) throw inaccurate(name, mode);
  return best;
}

/** The expansion of `S2` converges like `z^-2k`; from here on it needs few terms. */
const S2_SERIES_START = 3;

function radialS2(name: string, call: SpheroidalCall, z: number): { f: number; df: number } {
  const { mode, order: m } = call;
  if (mode === null || Number.isNaN(z)) return { f: NaN, df: NaN };
  if (z === 1 || call.gamma === 0) return { f: -Infinity, df: Infinity };
  if (z === Infinity) return { f: 0, df: 0 };
  const gamma = Math.abs(call.gamma);
  const parity = call.gamma < 0 && mode.n % 2 === 0 ? -1 : 1;
  const weights = radialCoefficients(name, mode);
  let from = Math.max(z, S2_SERIES_START);
  let start = besselSeries(mode, weights, gamma, from, true);
  for (let i = 0; i < 8 && !(start.loss < 1e-14); i++) {
    const further = besselSeries(mode, weights, gamma, from * 1.7, true);
    if (!(further.loss < start.loss)) break;
    from *= 1.7;
    start = further;
  }
  if (!(start.loss < MAX_RELATIVE_LOSS) || !Number.isFinite(start.f)) {
    // y_n(gamma z) beyond the largest double: S2 overflows as well.
    if (sphericalBesselY(mode.n, gamma * from) === -Infinity) return { f: -Infinity, df: Infinity };
    throw inaccurate(name, mode);
  }
  if (from === z) return { f: parity * start.f, df: parity * start.df };
  // Inward continuation: S2 grows towards z = 1, so errors of the start value do not.
  const s2 = (from - 1) * (from + 1);
  const power = Math.pow(s2, -m / 2);
  const { v, dv } = continueSolution(
    mode,
    from,
    parity * start.f * power,
    parity * power * (start.df - (m * from * start.f) / s2),
    z
  );
  return finiteOrThrow(name, mode, applyPrefactor(m, z, v, dv));
}

function checkRadialArgument(name: string, z: number): void {
  realArgument(name, 'z', z);
  if (z < 1) throw new RangeError(`${name}: z must be >= 1, got ${z}`);
}

/**
 * Radial spheroidal function of the first kind `S1_{n,m}(gamma, z)` (Wolfram
 * `SpheroidalS1[n, m, gamma, z]`, DLMF §30.11) for integers `0 <= |m| <= n`, real `gamma` and
 * real `z >= 1`. It behaves like `j_n(gamma z)` for large `z` and does not depend on the sign of
 * `m`.
 *
 * @param n - Degree, an integer in `[0, 1000]`
 * @param m - Order, an integer with `|m| <= n`
 * @param gamma - Real spheroidicity, `|gamma| <= 1000`
 * @param z - Real argument, `z >= 1`
 * @returns The value
 * @throws TypeError if an argument has a wrong type
 * @throws RangeError if an argument is out of its range, or `gamma` is too large for an accurate
 *   normalisation (see the module header)
 *
 * @example
 * SpheroidalS1(0, 0, 0, 2) // 1
 */
export function SpheroidalS1(n: number, m: number, gamma: number, z: number): number {
  checkRadialArgument('SpheroidalS1', z);
  return radialS1('SpheroidalS1', prepare('SpheroidalS1', n, m, gamma, false), z).f;
}

/**
 * Derivative with respect to `z` of {@link SpheroidalS1} (Wolfram `SpheroidalS1Prime`). For
 * `|m| = 1` it is infinite at `z = 1`.
 *
 * @param n - Degree, an integer in `[0, 1000]`
 * @param m - Order, an integer with `|m| <= n`
 * @param gamma - Real spheroidicity, `|gamma| <= 1000`
 * @param z - Real argument, `z >= 1`
 * @returns The derivative
 * @throws TypeError if an argument has a wrong type
 * @throws RangeError as {@link SpheroidalS1}
 *
 * @example
 * SpheroidalS1Prime(1, 0, 1, 2) // the derivative of pro_rad1(0, 1, 1, 2) of SciPy
 */
export function SpheroidalS1Prime(n: number, m: number, gamma: number, z: number): number {
  checkRadialArgument('SpheroidalS1Prime', z);
  return radialS1('SpheroidalS1Prime', prepare('SpheroidalS1Prime', n, m, gamma, false), z).df;
}

/**
 * Radial spheroidal function of the second kind `S2_{n,m}(gamma, z)` (Wolfram
 * `SpheroidalS2[n, m, gamma, z]`, DLMF §30.11) for integers `0 <= |m| <= n`, real `gamma` and
 * real `z > 1`. It behaves like `y_n(gamma z)` for large `z`; the Wronskian is
 * `S1 S2' - S1' S2 = 1 / (gamma (z^2 - 1))`. `z = 1` and `gamma = 0` give `-Infinity`.
 *
 * @param n - Degree, an integer in `[0, 1000]`
 * @param m - Order, an integer with `|m| <= n`
 * @param gamma - Real spheroidicity, `|gamma| <= 1000`
 * @param z - Real argument, `z >= 1`
 * @returns The value
 * @throws TypeError if an argument has a wrong type
 * @throws RangeError as {@link SpheroidalS1}
 *
 * @example
 * SpheroidalS2(0, 0, 1, 1.5) // pro_rad2(0, 0, 1, 1.5) of SciPy
 */
export function SpheroidalS2(n: number, m: number, gamma: number, z: number): number {
  checkRadialArgument('SpheroidalS2', z);
  return radialS2('SpheroidalS2', prepare('SpheroidalS2', n, m, gamma, false), z).f;
}

/**
 * Derivative with respect to `z` of {@link SpheroidalS2} (Wolfram `SpheroidalS2Prime`). `z = 1`
 * and `gamma = 0` give `Infinity`.
 *
 * @param n - Degree, an integer in `[0, 1000]`
 * @param m - Order, an integer with `|m| <= n`
 * @param gamma - Real spheroidicity, `|gamma| <= 1000`
 * @param z - Real argument, `z >= 1`
 * @returns The derivative
 * @throws TypeError if an argument has a wrong type
 * @throws RangeError as {@link SpheroidalS1}
 *
 * @example
 * SpheroidalS2Prime(0, 0, 1, 1.5) // the derivative of pro_rad2(0, 0, 1, 1.5) of SciPy
 */
export function SpheroidalS2Prime(n: number, m: number, gamma: number, z: number): number {
  checkRadialArgument('SpheroidalS2Prime', z);
  return radialS2('SpheroidalS2Prime', prepare('SpheroidalS2Prime', n, m, gamma, false), z).df;
}

/**
 * Spheroidal joining factor `K_n^m(gamma)` (Wolfram `SpheroidalJoiningFactor[n, m, gamma]`, DLMF
 * 30.11.8–30.11.10): `S1_{n,m}(gamma, z) = K PS_{n,m}(gamma, z)`, where `PS` for `z > 1` is the
 * continuation with the factor `(z^2 - 1)^(m/2)` (the Legendre function of type 3, without the
 * Condon–Shortley sign).
 *
 * @param n - Degree, an integer in `[0, 1000]`
 * @param m - Order, an integer with `|m| <= n`
 * @param gamma - Real spheroidicity, `|gamma| <= 1000`
 * @returns The factor
 * @throws TypeError if an argument has a wrong type
 * @throws RangeError as {@link SpheroidalS1}
 *
 * @example
 * SpheroidalJoiningFactor(0, 0, 0) // 1
 */
export function SpheroidalJoiningFactor(n: number, m: number, gamma: number): number {
  const name = 'SpheroidalJoiningFactor';
  const call = prepare(name, n, m, gamma, false);
  if (call.mode === null) return NaN;
  const { n: degree, m: order } = call.mode;
  const gammaSize = Math.abs(call.gamma);
  if (gammaSize === 0) return degree === 0 ? 1 : 0;
  const joining = joiningFactor(name, call.mode, gammaSize);
  if (joining === null) throw inaccurate(name, call.mode);
  const parity = call.gamma < 0 && degree % 2 === 1 ? -1 : 1;
  const factor = parity * timesSignedLog(1, joining);
  if (!call.negativeOrder) return factor;
  // P_n^-m = (n-m)!/(n+m)! P_n^m for type 3.
  return factor * Math.exp(_lgamma(degree + order + 1) - _lgamma(degree - order + 1));
}
