/**
 * Spheroidal wave functions with the interface of `scipy.special` (#1631): the oblate characteristic
 * values and angular functions, the prolate and oblate radial functions of both kinds, and the `*_cv`
 * forms that take a precomputed characteristic value.
 *
 * With `S(η) = (1-η²)^{m/2} u(η)` and `R(ξ) = (ξ² ∓ 1)^{m/2} v(ξ)`, the factors `u` and `v` satisfy one ODE,
 * `(x² - s) y'' + 2(m+1) x y' + (k x² - (λ - m(m+1))) y = 0`, with polynomial coefficients. Every function
 * here is a solution of that ODE, fixed where it is known and carried by Taylor steps in the
 * direction in which it does not decay against the second solution:
 * - the angular functions from the regular point `η = 1` (prolate) or from `η = 0` (oblate), with the
 *   normalisation of Flammer (`S` agrees with `P_n^m` at 0, in value or in slope);
 * - `R⁽²⁾` inwards from its large-`ξ` expansion `R⁽³⁾ = R⁽¹⁾ + i R⁽²⁾ ~ (-i)^{n+1} e^{icξ} / (cξ)`;
 * - `R⁽¹⁾` as the regular solution from `ξ = 1` or `ξ = 0`, scaled to the same expansion.
 *
 * So no expansion coefficient is needed and the accuracy does not degrade as `c` grows.
 *
 * @packageDocumentation
 */

import { assertLoopOrder } from '../../shared/limits.js';
import { symTridiagEigenvalue } from '../../numeric/matrix-numerics/tridiagonal-eigen.js';
import { requireInteger, requireNumber } from '../special-args.js';
import {
  carryWave,
  frobeniusReach,
  matchFactor,
  outgoingWave,
  regularAtOne,
  regularSolution,
  type Kind,
  type OutgoingWave,
} from './singular-wave-equation.js';
import type { ValueAndSlope } from './taylor-ode-stepper.js';

/** Largest degree `n`. */
const MAX_DEGREE = 2000;

/** Largest `c`: the cost of a value grows in proportion to it. */
const MAX_SIZE_PARAMETER = 2000;

/** Check `m`, `n` and `c`; returns true when `c` is NaN. */
function checkMode(fn: string, m: number, n: number, c: number): boolean {
  requireInteger(fn, 'm', m, 0);
  requireInteger(fn, 'n', n, m);
  requireNumber(fn, 'c', c);
  assertLoopOrder(fn, 'n', n, MAX_DEGREE);
  if (Number.isNaN(c)) return true;
  if (Math.abs(c) > MAX_SIZE_PARAMETER) {
    throw new RangeError(`${fn}: |c| must be at most ${MAX_SIZE_PARAMETER}, got ${c}`);
  }
  return false;
}

/** Characteristic value `λ_mn(c)`, an eigenvalue of the Legendre-expansion matrix (DLMF 30.8.3). */
function eigenvalue(kind: Kind, m: number, n: number, c: number): number {
  const c2 = kind * c * c;
  if (c2 === 0) return n * (n + 1);
  const index = Math.floor((n - m) / 2);
  const size = index + 25 + Math.ceil(Math.abs(c));
  const diagonal = new Float64Array(size);
  const off = new Float64Array(size - 1);
  for (let i = 0; i < size; i++) {
    const l = m + ((n - m) % 2) + 2 * i;
    // <l| x² |l> and <l+2| x² |l> in the orthonormal associated Legendre functions.
    diagonal[i] =
      l * (l + 1) + (c2 * (2 * l * (l + 1) - 2 * m * m - 1)) / ((2 * l - 1) * (2 * l + 3));
    if (i < size - 1) {
      const a = l + 1;
      const b = l + 2;
      off[i] =
        (Math.abs(c2) * Math.sqrt((a * a - m * m) * (b * b - m * m))) /
        ((2 * l + 3) * Math.sqrt((2 * l + 1) * (2 * l + 5)));
    }
  }
  return symTridiagEigenvalue(diagonal, off, index);
}

/** Take `cv` as the characteristic value after a check against the computed one. */
function checkedEigenvalue(
  fn: string,
  kind: Kind,
  m: number,
  n: number,
  c: number,
  cv: number
): number {
  requireNumber(fn, 'cv', cv);
  if (Number.isNaN(cv)) return NaN;
  const lambda = eigenvalue(kind, m, n, c);
  if (!(Math.abs(cv - lambda) <= 1e-6 * Math.max(1, Math.abs(lambda), c * c))) {
    throw new RangeError(
      `${fn}: cv must be the characteristic value of m, n and c (${lambda}), got ${cv}`
    );
  }
  return cv;
}

// =============================================================================
// Angular functions
// =============================================================================

/** `(P_n^m / (1-x²)^{m/2})` at 0 for an even `n-m`, and its derivative at 0 for an odd one. */
function legendreAtZero(m: number, n: number): ValueAndSlope {
  let value = 1;
  for (let i = 1; i <= m; i++) value *= 2 * i - 1;
  if ((n - m) % 2 === 0) {
    for (let l = m + 2; l <= n; l += 2) value *= -(l + m - 1) / (l - m);
    return [value, 0];
  }
  value *= 2 * m + 1;
  for (let l = m + 3; l <= n; l += 2) value *= -(l + m) / (l - m - 1);
  return [0, value];
}

/** The factor `u` of the angular function and its derivative at `x` in `[0, 1]`. */
function angularFactor(
  kind: Kind,
  m: number,
  n: number,
  c: number,
  lambda: number,
  x: number
): ValueAndSlope {
  const k = kind * c * c;
  const atZero = legendreAtZero(m, n);
  if (kind === 1) {
    // The function decays towards η = 1 for a large c: carry the regular solution inwards.
    const zero = regularSolution(k, m, lambda, 0);
    const factor = atZero[0] !== 0 ? atZero[0] / zero[0] : atZero[1] / zero[1];
    const u = x === 0 ? zero : regularSolution(k, m, lambda, x);
    return x === 0 ? atZero : [factor * u[0], factor * u[1]];
  }
  const reach = frobeniusReach(k, m, lambda);
  if (x <= 1 - reach) return carryWave(1, k, m, lambda, 0, atZero, x);
  const edge = carryWave(1, k, m, lambda, 0, atZero, 1 - reach);
  const local = regularAtOne(k, m, lambda, -reach);
  const factor = matchFactor(local, edge, reach);
  const u = regularAtOne(k, m, lambda, x - 1);
  return [factor * u[0], factor * u[1]];
}

/** Value and derivative of the angular function of the first kind. */
function angular(
  kind: Kind,
  m: number,
  n: number,
  c: number,
  lambda: number,
  x: number
): ValueAndSlope {
  const ax = Math.abs(x);
  const [u, du] = angularFactor(kind, m, n, c, lambda, ax);
  const s = (1 - ax) * (1 + ax);
  const value = s ** (m / 2) * u;
  let slope = s ** (m / 2) * du;
  if (m > 0) slope -= m * ax * u * (m === 2 ? 1 : s ** (m / 2 - 1));
  const odd = (n - m) % 2 === 1;
  return x < 0 ? [odd ? -value : value, odd ? slope : -slope] : [value, slope];
}

function requireAngle(fn: string, x: number): void {
  requireNumber(fn, 'x', x);
  if (x < -1 || x > 1) throw new RangeError(`${fn}: x must be in [-1, 1], got ${x}`);
}

// =============================================================================
// Radial functions
// =============================================================================

/** `R⁽¹⁾ + i R⁽²⁾ ~ (-i)^{n+1} e^{icξ} / (cξ)` without its factor `(ξ² - s)^{m/2}`. */
function outgoingRadial(
  kind: Kind,
  m: number,
  n: number,
  c: number,
  lambda: number,
  x: number
): OutgoingWave {
  const [re, im] = [
    [0, -1],
    [-1, 0],
    [0, 1],
    [1, 0],
  ][n % 4];
  return outgoingWave(kind, m, c, lambda, { re: re / c, im: im / c }, x);
}

/** Put the factor `(ξ² - s)^{m/2}` back on a solution `v`. */
function withFactor(kind: Kind, m: number, xi: number, v: ValueAndSlope): ValueAndSlope {
  if (m === 0) return v;
  const s = kind === 1 ? (xi - 1) * (xi + 1) : xi * xi + 1;
  const f = s ** (m / 2);
  const df = m === 2 ? 2 * xi : m * xi * s ** (m / 2 - 1);
  return [f * v[0], f * v[1] + df * v[0]];
}

/** The regular radial solution (up to a factor) at `x`. */
function regularRadial(
  kind: Kind,
  m: number,
  n: number,
  c: number,
  lambda: number,
  x: number
): ValueAndSlope {
  if (kind === 1) return regularSolution(c * c, m, lambda, x);
  const start: ValueAndSlope = (n - m) % 2 === 0 ? [1, 0] : [0, 1];
  return carryWave(-1, c * c, m, lambda, 0, start, x);
}

/** Radial function of the given order (1 or 2) and its derivative. */
function radial(
  kind: Kind,
  order: 1 | 2,
  m: number,
  n: number,
  c: number,
  lambda: number,
  x: number
): ValueAndSlope {
  if (order === 2 && kind === 1 && x === 1) return [-Infinity, Infinity];
  const wave = outgoingRadial(kind, m, n, c, lambda, x);
  if (order === 2) {
    return withFactor(kind, m, x, carryWave(kind, c * c, m, lambda, wave.x, wave.second, x));
  }
  if (wave.x === x) return withFactor(kind, m, x, wave.first);
  const near = regularRadial(kind, m, n, c, lambda, x);
  const far = carryWave(kind, c * c, m, lambda, x, near, wave.x);
  // At x = 1 the prolate equation is singular, and the regular solution restarts from its series.
  const matched = kind === 1 && x === 1 ? regularSolution(c * c, m, lambda, wave.x) : far;
  const factor = matchFactor(matched, wave.first, 1 / c);
  return withFactor(kind, m, x, [factor * near[0], factor * near[1]]);
}

/** Check the arguments of a radial function; returns true when the result is NaN. */
function checkRadial(fn: string, kind: Kind, m: number, n: number, c: number, x: number): boolean {
  const nan = checkMode(fn, m, n, c);
  requireNumber(fn, 'x', x);
  if (nan || Number.isNaN(x)) return true;
  if (!(c > 0)) throw new RangeError(`${fn}: c must be > 0, got ${c}`);
  const low = kind === 1 ? 1 : 0;
  if (!(x >= low) || !Number.isFinite(x)) {
    throw new RangeError(`${fn}: x must be a finite number >= ${low}, got ${x}`);
  }
  return false;
}

// =============================================================================
// Characteristic values
// =============================================================================

/**
 * Characteristic value of the oblate spheroidal functions (`scipy.special.obl_cv`), the `λ` with
 * `(1-η²) S'' - 2η S' + (λ + c²η² - m²/(1-η²)) S = 0`.
 *
 * @param m - Order, an integer `>= 0`
 * @param n - Degree, an integer `>= m`
 * @param c - Spheroidal parameter
 *
 * @example
 * oblCv(0, 1, 1) // 1.393206310448419
 */
export function oblCv(m: number, n: number, c: number): number {
  return checkMode('oblCv', m, n, c) ? NaN : eigenvalue(-1, m, n, c);
}

/** The characteristic values of the degrees `m..n`. */
function eigenvalueSequence(fn: string, kind: Kind, m: number, n: number, c: number): number[] {
  const nan = checkMode(fn, m, n, c);
  return Array.from({ length: n - m + 1 }, (_, i) => (nan ? NaN : eigenvalue(kind, m, m + i, c)));
}

/**
 * Characteristic values of the oblate spheroidal functions for the degrees `m, m+1, …, n`
 * (`scipy.special.obl_cv_seq`).
 *
 * @param m - Order, an integer `>= 0`
 * @param n - Highest degree, an integer `>= m`
 * @param c - Spheroidal parameter
 *
 * @example
 * oblCvSeq(0, 1, 1) // [-0.3486024..., 1.3932063...]
 */
export function oblCvSeq(m: number, n: number, c: number): number[] {
  return eigenvalueSequence('oblCvSeq', -1, m, n, c);
}

/**
 * Characteristic values of the prolate spheroidal functions for the degrees `m, m+1, …, n`
 * (`scipy.special.pro_cv_seq`).
 *
 * @param m - Order, an integer `>= 0`
 * @param n - Highest degree, an integer `>= m`
 * @param c - Spheroidal parameter
 *
 * @example
 * proCvSeq(0, 1, 1) // [0.3190000..., 2.5930845...]
 */
export function proCvSeq(m: number, n: number, c: number): number[] {
  return eigenvalueSequence('proCvSeq', 1, m, n, c);
}

// =============================================================================
// Public angular functions
// =============================================================================

/**
 * Oblate spheroidal angular function of the first kind and its derivative (`scipy.special.obl_ang1`).
 *
 * @param m - Order, an integer `>= 0`
 * @param n - Degree, an integer `>= m`
 * @param c - Spheroidal parameter
 * @param x - Argument in `[-1, 1]`
 * @returns `[S_mn(-ic, x), S'_mn(-ic, x)]` in the normalisation of Flammer
 *
 * @example
 * oblAng1(0, 0, 1, 0) // [1, 0]
 */
export function oblAng1(m: number, n: number, c: number, x: number): ValueAndSlope {
  const nan = checkMode('oblAng1', m, n, c);
  requireAngle('oblAng1', x);
  if (nan || Number.isNaN(x)) return [NaN, NaN];
  return angular(-1, m, n, c, eigenvalue(-1, m, n, c), x);
}

/**
 * {@link oblAng1} for a precomputed characteristic value (`scipy.special.obl_ang1_cv`).
 *
 * @param m - Order, an integer `>= 0`
 * @param n - Degree, an integer `>= m`
 * @param c - Spheroidal parameter
 * @param cv - Characteristic value `oblCv(m, n, c)`. A value that is not one throws a RangeError.
 * @param x - Argument in `[-1, 1]`
 */
export function oblAng1Cv(m: number, n: number, c: number, cv: number, x: number): ValueAndSlope {
  const nan = checkMode('oblAng1Cv', m, n, c);
  requireAngle('oblAng1Cv', x);
  if (nan || Number.isNaN(x) || Number.isNaN(cv)) return [NaN, NaN];
  return angular(-1, m, n, c, checkedEigenvalue('oblAng1Cv', -1, m, n, c, cv), x);
}

/**
 * Prolate spheroidal angular function of the first kind and its derivative for a precomputed
 * characteristic value (`scipy.special.pro_ang1_cv`).
 *
 * @param m - Order, an integer `>= 0`
 * @param n - Degree, an integer `>= m`
 * @param c - Spheroidal parameter
 * @param cv - Characteristic value (`spheroidalLambda(m, n, c)`). A value that is not one throws a RangeError.
 * @param x - Argument in `[-1, 1]`
 * @returns `[S_mn(c, x), S'_mn(c, x)]` in the normalisation of Flammer
 *
 * @example
 * proAng1Cv(0, 0, 1, proCvSeq(0, 0, 1)[0], 0) // [1, 0]
 */
export function proAng1Cv(m: number, n: number, c: number, cv: number, x: number): ValueAndSlope {
  const nan = checkMode('proAng1Cv', m, n, c);
  requireAngle('proAng1Cv', x);
  if (nan || Number.isNaN(x) || Number.isNaN(cv)) return [NaN, NaN];
  return angular(1, m, n, c, checkedEigenvalue('proAng1Cv', 1, m, n, c, cv), x);
}

// =============================================================================
// Public radial functions
// =============================================================================

/**
 * Oblate spheroidal radial function of the first kind and its derivative (`scipy.special.obl_rad1`).
 *
 * @param m - Order, an integer `>= 0`
 * @param n - Degree, an integer `>= m`
 * @param c - Spheroidal parameter, `> 0`
 * @param x - Argument, `>= 0`
 * @returns `[R⁽¹⁾_mn(-ic, ix), d/dx R⁽¹⁾_mn(-ic, ix)]`
 *
 * @example
 * oblRad1(0, 0, 1, 1) // [0.7472999495632598, -0.2815356165772331]
 */
export function oblRad1(m: number, n: number, c: number, x: number): ValueAndSlope {
  if (checkRadial('oblRad1', -1, m, n, c, x)) return [NaN, NaN];
  return radial(-1, 1, m, n, c, eigenvalue(-1, m, n, c), x);
}

/**
 * {@link oblRad1} for a precomputed characteristic value (`scipy.special.obl_rad1_cv`).
 *
 * @param m - Order, an integer `>= 0`
 * @param n - Degree, an integer `>= m`
 * @param c - Spheroidal parameter, `> 0`
 * @param cv - Characteristic value `oblCv(m, n, c)`. A value that is not one throws a RangeError.
 * @param x - Argument, `>= 0`
 */
export function oblRad1Cv(m: number, n: number, c: number, cv: number, x: number): ValueAndSlope {
  if (checkRadial('oblRad1Cv', -1, m, n, c, x) || Number.isNaN(cv)) return [NaN, NaN];
  return radial(-1, 1, m, n, c, checkedEigenvalue('oblRad1Cv', -1, m, n, c, cv), x);
}

/**
 * Oblate spheroidal radial function of the second kind and its derivative (`scipy.special.obl_rad2`).
 *
 * @param m - Order, an integer `>= 0`
 * @param n - Degree, an integer `>= m`
 * @param c - Spheroidal parameter, `> 0`
 * @param x - Argument, `>= 0`
 * @returns `[R⁽²⁾_mn(-ic, ix), d/dx R⁽²⁾_mn(-ic, ix)]`
 */
export function oblRad2(m: number, n: number, c: number, x: number): ValueAndSlope {
  if (checkRadial('oblRad2', -1, m, n, c, x)) return [NaN, NaN];
  return radial(-1, 2, m, n, c, eigenvalue(-1, m, n, c), x);
}

/**
 * {@link oblRad2} for a precomputed characteristic value (`scipy.special.obl_rad2_cv`).
 *
 * @param m - Order, an integer `>= 0`
 * @param n - Degree, an integer `>= m`
 * @param c - Spheroidal parameter, `> 0`
 * @param cv - Characteristic value `oblCv(m, n, c)`. A value that is not one throws a RangeError.
 * @param x - Argument, `>= 0`
 */
export function oblRad2Cv(m: number, n: number, c: number, cv: number, x: number): ValueAndSlope {
  if (checkRadial('oblRad2Cv', -1, m, n, c, x) || Number.isNaN(cv)) return [NaN, NaN];
  return radial(-1, 2, m, n, c, checkedEigenvalue('oblRad2Cv', -1, m, n, c, cv), x);
}

/**
 * Prolate spheroidal radial function of the first kind and its derivative for a precomputed
 * characteristic value (`scipy.special.pro_rad1_cv`).
 *
 * @param m - Order, an integer `>= 0`
 * @param n - Degree, an integer `>= m`
 * @param c - Spheroidal parameter, `> 0`
 * @param cv - Characteristic value (`spheroidalLambda(m, n, c)`). A value that is not one throws a RangeError.
 * @param x - Argument, `>= 1`
 * @returns `[R⁽¹⁾_mn(c, x), d/dx R⁽¹⁾_mn(c, x)]`
 */
export function proRad1Cv(m: number, n: number, c: number, cv: number, x: number): ValueAndSlope {
  if (checkRadial('proRad1Cv', 1, m, n, c, x) || Number.isNaN(cv)) return [NaN, NaN];
  return radial(1, 1, m, n, c, checkedEigenvalue('proRad1Cv', 1, m, n, c, cv), x);
}

/**
 * Prolate spheroidal radial function of the second kind and its derivative (`scipy.special.pro_rad2`).
 *
 * @param m - Order, an integer `>= 0`
 * @param n - Degree, an integer `>= m`
 * @param c - Spheroidal parameter, `> 0`
 * @param x - Argument, `>= 1`. The function is singular at 1, with the value `[-Infinity, Infinity]`.
 * @returns `[R⁽²⁾_mn(c, x), d/dx R⁽²⁾_mn(c, x)]`
 */
export function proRad2(m: number, n: number, c: number, x: number): ValueAndSlope {
  if (checkRadial('proRad2', 1, m, n, c, x)) return [NaN, NaN];
  return radial(1, 2, m, n, c, eigenvalue(1, m, n, c), x);
}

/**
 * {@link proRad2} for a precomputed characteristic value (`scipy.special.pro_rad2_cv`).
 *
 * @param m - Order, an integer `>= 0`
 * @param n - Degree, an integer `>= m`
 * @param c - Spheroidal parameter, `> 0`
 * @param cv - Characteristic value (`spheroidalLambda(m, n, c)`). A value that is not one throws a RangeError.
 * @param x - Argument, `>= 1`
 */
export function proRad2Cv(m: number, n: number, c: number, cv: number, x: number): ValueAndSlope {
  if (checkRadial('proRad2Cv', 1, m, n, c, x) || Number.isNaN(cv)) return [NaN, NaN];
  return radial(1, 2, m, n, c, checkedEigenvalue('proRad2Cv', 1, m, n, c, cv), x);
}
