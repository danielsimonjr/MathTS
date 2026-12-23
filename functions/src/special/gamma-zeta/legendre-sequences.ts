/**
 * Legendre sequences of `scipy.special` (#1631): the polynomial object `legendrePolynomial`, all the
 * degrees and derivatives of the first kind `legendrePAll`, and the functions of the second kind
 * `lqn` and `lqmn`.
 *
 * @packageDocumentation
 */

import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import {
  cxAbs,
  cxAdd,
  cxDiv,
  cxMul,
  cxScale,
  cxSqrt,
  cxSub,
  type Cx,
} from '@danielsimonjr/mathts-core/special';
import { poly1d, type Poly1d } from '../../typed/polynomial/poly1d.js';
import { assertLoopOrder } from '../../shared/limits.js';
import { readScalar, requireInteger, toComplex } from '../special-args.js';

/** Largest degree of a sequence. */
const MAX_DEGREE = 100_000;

/** Largest order `m` or derivative order. */
const MAX_DERIVATIVE = 300;

/** Largest number of returned entries. */
const MAX_ENTRIES = 5_000_000;

/** Options of {@link legendrePolynomial}. */
export interface LegendrePolynomialOptions {
  /** Scale the polynomial so that its leading coefficient is 1 (default `false`). */
  monic?: boolean;
}

/**
 * Legendre polynomial `P_n` as a polynomial object with its power-basis coefficients
 * (`scipy.special.legendre`; the MathTS name `legendre` is the MATLAB function of the associated
 * Legendre values).
 *
 * @param n - Degree, an integer from 0 to 500. The coefficients of a higher degree cancel too much.
 * @param options - `monic` scales the leading coefficient to 1
 * @returns A `Poly1d` with the coefficients in descending powers
 *
 * @example
 * legendrePolynomial(3).coeffs // [2.5, 0, -1.5, 0]
 * legendrePolynomial(3, { monic: true }).coeffs // [1, 0, -0.6, 0]
 */
export function legendrePolynomial(n: number, options: LegendrePolynomialOptions = {}): Poly1d {
  requireInteger('legendrePolynomial', 'n', n, 0);
  assertLoopOrder('legendrePolynomial', 'n', n, 500);
  const { monic = false } = options;
  if (typeof monic !== 'boolean') {
    throw new TypeError(`legendrePolynomial: monic must be a boolean, got ${typeof monic}`);
  }
  const coeffs = new Array<number>(n + 1).fill(0);
  let c = 1;
  if (!monic) for (let j = 1; j <= n; j++) c *= (2 * j - 1) / j;
  for (let k = 0; 2 * k <= n; k++) {
    coeffs[2 * k] = c;
    c *= -((n - 2 * k) * (n - 2 * k - 1)) / (2 * (k + 1) * (2 * n - 2 * k - 1));
  }
  return poly1d(coeffs);
}

// =============================================================================
// First kind
// =============================================================================

/** Options of {@link legendrePAll}. */
export interface LegendrePAllOptions {
  /** Highest derivative order (default 0). */
  diffN?: number;
}

/** `d^k P_l / dz^k` for `l = 0..n`, by the recurrence of the Gegenbauer polynomials. */
function derivativeRow(k: number, n: number, z: Cx): Cx[] {
  const row: Cx[] = [];
  let previous: Cx = { re: 0, im: 0 };
  let current: Cx = { re: 1, im: 0 };
  for (let j = 1; j <= k; j++) current = cxScale(current, 2 * j - 1);
  for (let l = 0; l <= n; l++) {
    if (l < k) row.push({ re: 0, im: 0 });
    else if (l === k) row.push(current);
    else {
      const next = cxScale(
        cxSub(cxScale(cxMul(z, current), 2 * l - 1), cxScale(previous, l + k - 1)),
        1 / (l - k)
      );
      previous = current;
      current = next;
      row.push(next);
    }
  }
  return row;
}

/**
 * Legendre polynomials of the first kind and their derivatives for all the degrees `0..n`
 * (`scipy.special.legendre_p_all`).
 *
 * @param n - Highest degree, an integer `>= 0`
 * @param z - Real or complex argument, or a vector of real arguments
 * @param options - `diffN` is the highest derivative order
 * @returns An array of the shape `[diffN + 1][n + 1]`: entry `[i][j]` is the `i`-th derivative of `P_j`.
 *   A vector `z` adds a last axis.
 *
 * @example
 * legendrePAll(2, 0.5) // [[1, 0.5, -0.125]]
 * legendrePAll(2, 0.5, { diffN: 1 }) // [[1, 0.5, -0.125], [0, 1, 1.5]]
 */
export function legendrePAll(n: number, z: number, options?: LegendrePAllOptions): number[][];
export function legendrePAll(n: number, z: Complex, options?: LegendrePAllOptions): Complex[][];
export function legendrePAll(
  n: number,
  z: readonly number[] | Float64Array,
  options?: LegendrePAllOptions
): number[][][];
export function legendrePAll(
  n: number,
  z: number | Complex | readonly number[] | Float64Array,
  options: LegendrePAllOptions = {}
): number[][] | Complex[][] | number[][][] {
  requireInteger('legendrePAll', 'n', n, 0);
  assertLoopOrder('legendrePAll', 'n', n, MAX_DEGREE);
  const { diffN = 0 } = options;
  requireInteger('legendrePAll', 'diffN', diffN, 0);
  assertLoopOrder('legendrePAll', 'diffN', diffN, MAX_DERIVATIVE);
  const orders = Array.from({ length: diffN + 1 }, (_, k) => k);
  if (Array.isArray(z) || z instanceof Float64Array) {
    assertLoopOrder('legendrePAll', 'result size', (n + 1) * (diffN + 1) * z.length, MAX_ENTRIES);
    const points = Array.from(z as ArrayLike<number>);
    return orders.map((k) => {
      const columns = points.map((x) => derivativeRow(k, n, readScalar('legendrePAll', 'z', x)));
      return Array.from({ length: n + 1 }, (_, j) => columns.map((c) => c[j].re));
    });
  }
  const point = readScalar('legendrePAll', 'z', z);
  const rows = orders.map((k) => derivativeRow(k, n, point));
  return isComplex(z)
    ? rows.map((row) => row.map(toComplex))
    : rows.map((row) => row.map((v) => v.re));
}

// =============================================================================
// Second kind
// =============================================================================

/** `ln(1 + w)`, accurate for a small `w`. */
function cxLog1p(w: Cx): Cx {
  return {
    re: 0.5 * Math.log1p(2 * w.re + w.re * w.re + w.im * w.im),
    im: Math.atan2(w.im, 1 + w.re),
  };
}

/** `z² - 1` without cancellation near `±1`. */
function squareMinusOne(z: Cx): Cx {
  return cxMul({ re: z.re - 1, im: z.im }, { re: z.re + 1, im: z.im });
}

/** `Q_0..Q_n` at `z`, `z ≠ ±1`: the functions on the cut for `|z| < 1`, off the cut otherwise. */
function secondKind(n: number, z: Cx): Cx[] {
  const one: Cx = { re: 1, im: 0 };
  const inside = cxAbs(z) < 1;
  // Q_0 is odd; the half plane Re z >= 0 keeps 1 + w away from 0.
  const flip = z.re < 0;
  const u = flip ? cxScale(z, -1) : z;
  const w = inside ? cxDiv(cxScale(u, 2), cxSub(one, u)) : cxDiv({ re: 2, im: 0 }, cxSub(u, one));
  const q0 = cxScale(cxLog1p(w), flip ? -0.5 : 0.5);
  const q: Cx[] = [q0];
  if (n === 0) return q;
  // Off the cut Q_l is the minimal solution, |Q_l / P_l| ~ e^{-2lθ} with cosh θ = z.
  const root = cxSqrt(squareMinusOne(z));
  const theta = Math.abs(Math.log(Math.max(cxAbs(cxAdd(z, root)), cxAbs(cxSub(z, root)))));
  if (n * theta > 0.5) {
    const start = n + Math.ceil(20 / theta) + 5;
    let ratio: Cx = { re: 0, im: 0 };
    const ratios: Cx[] = [];
    for (let l = start; l >= 1; l--) {
      // Q_l / Q_{l-1} = l / ((2l+1) z - (l+1) Q_{l+1}/Q_l)
      ratio = cxDiv({ re: l, im: 0 }, cxSub(cxScale(z, 2 * l + 1), cxScale(ratio, l + 1)));
      if (l <= n) ratios[l] = ratio;
    }
    // Inside the unit disc the cut function has a part of the first kind and is not minimal.
    if (!inside) {
      for (let l = 1; l <= n; l++) q.push(cxMul(q[l - 1], ratios[l]));
      return q;
    }
  }
  q.push(cxSub(cxMul(z, q0), one));
  for (let l = 2; l <= n; l++) {
    q.push(cxScale(cxSub(cxScale(cxMul(z, q[l - 1]), 2 * l - 1), cxScale(q[l - 2], l - 1)), 1 / l));
  }
  return q;
}

/** `Q'_0..Q'_n` from the values. */
function secondKindSlopes(q: readonly Cx[], z: Cx): Cx[] {
  const s = squareMinusOne(z);
  return q.map((v, l) =>
    l === 0 ? cxDiv({ re: -1, im: 0 }, s) : cxScale(cxDiv(cxSub(cxMul(z, v), q[l - 1]), s), l)
  );
}

function isSingular(z: Cx): boolean {
  return z.im === 0 && Math.abs(z.re) === 1;
}

/** Values and derivatives of a sequence. */
type Sequence<T> = [T[], T[]];

/**
 * Legendre functions of the second kind `Q_0(z), …, Q_n(z)` and their derivatives
 * (`scipy.special.lqn`).
 *
 * For `|z| < 1` these are the functions on the cut, with `Q_0(z) = ln((1+z)/(1-z)) / 2`. For `|z| >= 1`
 * they are the functions off the cut, with `Q_0(z) = ln((z+1)/(z-1)) / 2`.
 *
 * @param n - Highest degree, an integer `>= 0`
 * @param z - Real or complex argument. At the singular points `±1` every entry is `Infinity`.
 * @returns `[values, derivatives]`, each of length `n + 1`
 *
 * @example
 * lqn(1, 0.5) // [[0.5493061443340549, -0.7253469278329726], [1.3333333333333333, 1.2159728110007215]]
 */
export function lqn(n: number, z: number): Sequence<number>;
export function lqn(n: number, z: Complex): Sequence<Complex>;
export function lqn(n: number, z: number | Complex): Sequence<number> | Sequence<Complex> {
  requireInteger('lqn', 'n', n, 0);
  assertLoopOrder('lqn', 'n', n, MAX_DEGREE);
  const t = readScalar('lqn', 'z', z);
  const singular: Cx[] = new Array<Cx>(n + 1).fill({ re: Infinity, im: 0 });
  const values = isSingular(t) ? singular : secondKind(n, t);
  const slopes = isSingular(t) ? singular : secondKindSlopes(values, t);
  return isComplex(z)
    ? [values.map(toComplex), slopes.map(toComplex)]
    : [values.map((v) => v.re), slopes.map((v) => v.re)];
}

/**
 * Associated Legendre functions of the second kind `Q_j^i(z)` for the orders `i = 0..m` and the
 * degrees `j = 0..n`, and their derivatives (`scipy.special.lqmn`).
 *
 * `Q_j^i = (-1)^i (1-z²)^{i/2} d^i Q_j/dz^i` for `|z| < 1`, and `(z²-1)^{i/2} d^i Q_j/dz^i` with the principal
 * square root for `|z| >= 1`, with the `Q_j` of {@link lqn}. As in SciPy, `i` may exceed `j`.
 *
 * @param m - Highest order, an integer `>= 0`
 * @param n - Highest degree, an integer `>= 0`
 * @param z - Real or complex argument. At the singular points `±1` every entry is `Infinity`.
 * @returns `[values, derivatives]`, each of the shape `[m + 1][n + 1]`
 *
 * @example
 * lqmn(1, 1, 0.5)[0] // [[0.5493..., -0.7253...], [-1.1547..., -1.0530...]]
 */
export function lqmn(m: number, n: number, z: number): Sequence<number[]>;
export function lqmn(m: number, n: number, z: Complex): Sequence<Complex[]>;
export function lqmn(
  m: number,
  n: number,
  z: number | Complex
): Sequence<number[]> | Sequence<Complex[]> {
  requireInteger('lqmn', 'm', m, 0);
  requireInteger('lqmn', 'n', n, 0);
  assertLoopOrder('lqmn', 'm', m, MAX_DERIVATIVE);
  assertLoopOrder('lqmn', 'n', n, MAX_DEGREE);
  assertLoopOrder('lqmn', 'result size', (m + 1) * (n + 1), MAX_ENTRIES);
  const t = readScalar('lqmn', 'z', z);
  const grid = (): Cx[][] =>
    Array.from({ length: m + 1 }, () => new Array<Cx>(n + 1).fill({ re: Infinity, im: 0 }));
  const values = grid();
  const slopes = grid();
  if (!isSingular(t)) {
    const inside = cxAbs(t) < 1;
    const q = secondKind(n, t);
    const dq = secondKindSlopes(q, t);
    const s = squareMinusOne(t);
    // The factor of one more order: -√(1-z²) on the cut, √(z²-1) off it.
    const step = inside ? cxScale(cxSqrt(cxScale(s, -1)), -1) : cxSqrt(s);
    const logSlope = cxDiv(t, s);
    for (let j = 0; j <= n; j++) {
      let factor: Cx = { re: 1, im: 0 };
      let d0 = q[j];
      let d1 = dq[j];
      for (let i = 0; i <= m; i++) {
        values[i][j] = cxMul(factor, d0);
        slopes[i][j] = cxMul(factor, cxAdd(d1, cxScale(cxMul(logSlope, d0), i)));
        // (z²-1) y^(i+2) = -2(i+1) z y^(i+1) + (j(j+1) - i(i+1)) y^(i), the differentiated ODE.
        const d2 = cxDiv(
          cxAdd(cxScale(cxMul(t, d1), -2 * (i + 1)), cxScale(d0, j * (j + 1) - i * (i + 1))),
          s
        );
        d0 = d1;
        d1 = d2;
        factor = cxMul(factor, step);
      }
    }
  }
  if (isComplex(z)) {
    return [values.map((r) => r.map(toComplex)), slopes.map((r) => r.map(toComplex))];
  }
  return [values.map((r) => r.map((v) => v.re)), slopes.map((r) => r.map((v) => v.re))];
}
