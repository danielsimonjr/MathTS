/**
 * B-spline objects, fitting, and MATLAB/SciPy/Mathcad spline builders:
 * - {@link BSpline} (SciPy `scipy.interpolate.BSpline`)
 * - {@link make_interp_spline} (SciPy interpolating B-spline with `bc_type`)
 * - {@link splrep}, {@link splev}, {@link UnivariateSpline} (SciPy FITPACK-style API)
 * - {@link spmak}, {@link spapi}, {@link spap2}, {@link spaps}, {@link spcrv} (MATLAB B-form toolbox)
 * - {@link Binterp} (Mathcad Durbin-Watson knot-selected B-spline)
 *
 * @packageDocumentation
 */

import { durbinWatson } from '@danielsimonjr/mathts-statistics/internal/analysis';
import type { BSplineTuple } from '../elementwise-and-fitting/bspline.js';
import {
  assertFiniteArray,
  assertNonDecreasing,
  assertStrictIncreasing,
  isNumericSequence,
  solveDenseLinear,
  toNumericArray,
  toNumericMatrix,
  type SplineVectorInput,
} from './helpers.js';
import { PPoly, type ExtrapolateMode } from './ppoly.js';
import { buildCubicSplinePPoly, type CubicSplineBC } from './cubic-splines.js';
import { aptknt, augknt, aveknt, evalBSplineBasisOrder, knt2brk } from './knots.js';
import { checkSplineKnots } from '../dierckx-splines/knot-checks.js';
import { variationalSpline } from '../dierckx-splines/variational-spline.js';
import {
  clampedKnots,
  fitSmoothingSpline,
  fitUnivariateSpline,
  leastSquaresSpline,
  periodicKnots,
  type SmoothingProblem,
} from '../dierckx-splines/smoothing-core.js';

/**
 * MATLAB Curve Fitting Toolbox univariate B-form spline structure (`form: 'B-'`).
 *
 * For scalar splines (`dim === 1`), `coefs` is `number[]` of length `number`.
 * For vector-valued splines (`dim > 1`), `coefs` is `number[][]` of shape `[dim, number]`
 * (matching MATLAB's column-per-coefficient convention).
 */
export interface BForm {
  /** Discriminant identifying MATLAB B-form. */
  readonly form: 'B-';
  /** Non-decreasing knot sequence of length `number + order`. */
  readonly knots: number[];
  /** B-spline control coefficients (`number[]` for `dim === 1`, `number[][]` for `dim > 1`). */
  readonly coefs: number[] | number[][];
  /** Number of B-spline basis functions (`knots.length - order`). */
  readonly number: number;
  /** Spline order (`degree + 1`). */
  readonly order: number;
  /** Target value dimension (`1` for scalar, `> 1` for curves). */
  readonly dim: number;
}

/**
 * MATLAB Curve Fitting Toolbox 2-D tensor-product B-form spline structure (`form: 'B-2d'`).
 */
export interface BForm2D {
  /** Discriminant identifying a 2-D tensor-product B-form. */
  readonly form: 'B-2d';
  /** Knot vectors `[tx, ty]`. */
  readonly knots: [number[], number[]];
  /** Control-coefficient matrix of shape `[nx, ny]`. */
  readonly coefs: number[][];
  /** Coefficient counts `[nx, ny]`. */
  readonly number: [number, number];
  /** Spline orders `[kx, ky]`. */
  readonly order: [number, number];
  /** Value dimension (1). */
  readonly dim: number;
}

/** Evaluate a scalar B-spline `(t, c, k)` at `x` with fixed span or automatic span. */
function evalBSplinePoint(
  t: readonly number[],
  c: readonly number[],
  k: number,
  x: number,
  extrapolate: ExtrapolateMode
): number {
  if (Number.isNaN(x)) return NaN;
  const n = t.length - k - 1;
  const a = t[k];
  const b = t[n];

  let xe = x;
  if (extrapolate === 'periodic') {
    if (!Number.isFinite(x)) return NaN;
    const period = b - a;
    if (period <= 0) return c[0] ?? 0;
    let r = (x - a) % period;
    if (r < 0) r += period;
    xe = a + r;
  } else if (extrapolate === false && (x < a || x > b)) {
    return NaN;
  }

  // Locate span in [k, n - 1] (polynomial continuation outside [a, b])
  let span: number;
  if (xe <= a) {
    span = k;
    while (span < n - 1 && t[span] === t[span + 1]) span++;
  } else if (xe >= b) {
    span = n - 1;
    while (span > k && t[span] === t[span + 1]) span--;
  } else {
    let lo = k;
    let hi = n;
    while (hi - lo > 1) {
      const mid = (lo + hi) >>> 1;
      if (t[mid] <= xe) lo = mid;
      else hi = mid;
    }
    span = lo;
  }

  if (k === 0) {
    return c[span];
  }

  // Cox-de Boor basis evaluation on active span (exact polynomial extension when xe outside [t[span], t[span+1]])
  const N = new Array<number>(k + 1).fill(0);
  N[0] = 1;
  const left = new Array<number>(k + 1).fill(0);
  const right = new Array<number>(k + 1).fill(0);
  for (let j = 1; j <= k; j++) {
    left[j] = xe - t[span + 1 - j];
    right[j] = t[span + j] - xe;
    let saved = 0;
    for (let r = 0; r < j; r++) {
      const denom = right[r + 1] + left[j - r];
      const temp = denom === 0 ? 0 : N[r] / denom;
      N[r] = saved + right[r + 1] * temp;
      saved = left[j - r] * temp;
    }
    N[j] = saved;
  }
  let val = 0;
  for (let j = 0; j <= k; j++) {
    val += N[j] * c[span - k + j];
  }
  return val;
}

/**
 * Evaluate B-spline at a point `x` from the right limit (using the span starting at `x`),
 * used for exact conversion from B-spline to power basis.
 */
function evalBSplineRightLimit(
  t: readonly number[],
  c: readonly number[],
  k: number,
  span: number,
  x: number
): number {
  if (k === 0) return c[span];
  const N = new Array<number>(k + 1).fill(0);
  N[0] = 1;
  const left = new Array<number>(k + 1).fill(0);
  const right = new Array<number>(k + 1).fill(0);
  for (let j = 1; j <= k; j++) {
    left[j] = x - t[span + 1 - j];
    right[j] = t[span + j] - x;
    let saved = 0;
    for (let r = 0; r < j; r++) {
      const denom = right[r + 1] + left[j - r];
      const temp = denom === 0 ? 0 : N[r] / denom;
      N[r] = saved + right[r + 1] * temp;
      saved = left[j - r] * temp;
    }
    N[j] = saved;
  }
  let val = 0;
  for (let j = 0; j <= k; j++) {
    val += N[j] * c[span - k + j];
  }
  return val;
}

/**
 * Univariate B-spline in the B-spline basis (SciPy `scipy.interpolate.BSpline` parity).
 *
 * Represents `S(x) = sum_{j=0}^{n-1} c[j] * B_{j, k; t}(x)` where `n = t.length - k - 1`.
 * Provides exact evaluation, derivatives, antiderivatives, definite integration, Boehm knot
 * insertion, collocation design matrix construction, and lossless conversion to/from {@link PPoly}.
 *
 * @example
 * const spl = make_interp_spline([0, 1, 2, 3], [0, 1, 4, 9], 3);
 * spl.evaluate(1.5); // 2.25
 * spl.integrate(0, 3); // 9
 */
export class BSpline {
  /** Non-decreasing knot vector of length `n + k + 1`. */
  public readonly t: number[];
  /** B-spline coefficients of length `n = t.length - k - 1`. */
  public readonly c: number[];
  /** Polynomial degree (`k >= 0`). */
  public readonly k: number;
  /** Extrapolation behavior outside `[t[k], t[n]]`. */
  public extrapolate: ExtrapolateMode;

  /**
   * Construct a `BSpline` from knot vector `t`, coefficients `c`, and degree `k`.
   *
   * @param t - Non-decreasing knot sequence (length `>= 2*k + 2`)
   * @param c - B-spline coefficients (length `>= t.length - k - 1`)
   * @param k - Non-negative integer spline degree
   * @param extrapolate - Extrapolation mode (default `true`)
   */
  public constructor(
    t: SplineVectorInput,
    c: SplineVectorInput,
    k: number,
    extrapolate: ExtrapolateMode = true
  ) {
    if (typeof k !== 'number' || !Number.isInteger(k) || k < 0) {
      throw new RangeError('BSpline: degree k must be a non-negative integer');
    }
    const tArr = toNumericArray('BSpline', t, 't');
    const cArr = toNumericArray('BSpline', c, 'c');
    assertNonDecreasing('BSpline', tArr, 2 * k + 2, 't');
    assertFiniteArray('BSpline', cArr, 'c');
    const n = tArr.length - k - 1;
    if (cArr.length < n) {
      throw new RangeError(
        `BSpline: need at least ${n} coefficients for t.length=${tArr.length}, k=${k}`
      );
    }
    this.t = tArr;
    this.c = cArr.slice(0, n);
    this.k = k;
    this.extrapolate = extrapolate;
  }

  /** Underlying `{ t, c, k }` tuple compatible with `bsplineEval` and `splev`. */
  public get tck(): BSplineTuple {
    return { t: [...this.t], c: [...this.c], k: this.k };
  }

  /**
   * Evaluate the B-spline (or its `nu`-th derivative) at scalar or array `xq`.
   *
   * @param xq - Evaluation point or vector of points
   * @param nu - Derivative order (default `0`; negative computes antiderivative)
   * @param extrapolate - Optional override for extrapolation behavior
   * @returns Evaluated scalar or array
   */
  public evaluate(xq: number, nu?: number, extrapolate?: ExtrapolateMode): number;
  public evaluate(xq: SplineVectorInput, nu?: number, extrapolate?: ExtrapolateMode): number[];
  public evaluate(
    xq: number | SplineVectorInput,
    nu = 0,
    extrapolate: ExtrapolateMode = this.extrapolate
  ): number | number[] {
    if (!Number.isInteger(nu)) {
      throw new RangeError('BSpline.evaluate: derivative order nu must be an integer');
    }
    if (nu !== 0) {
      const target = nu > 0 ? this.derivative(nu) : this.antiderivative(-nu);
      return typeof xq === 'number'
        ? target.evaluate(xq, 0, extrapolate)
        : target.evaluate(xq, 0, extrapolate);
    }
    if (typeof xq === 'number') {
      return evalBSplinePoint(this.t, this.c, this.k, xq, extrapolate);
    }
    const pts = toNumericArray('BSpline.evaluate', xq, 'x');
    return pts.map((v) => evalBSplinePoint(this.t, this.c, this.k, v, extrapolate));
  }

  /**
   * Construct a `BSpline` representing the `nu`-th derivative of this spline.
   *
   * @param nu - Derivative order (default `1`)
   * @returns Derivative `BSpline`
   */
  public derivative(nu = 1): BSpline {
    if (!Number.isInteger(nu)) {
      throw new RangeError('BSpline.derivative: nu must be an integer');
    }
    if (nu === 0) {
      return new BSpline(this.t, this.c, this.k, this.extrapolate);
    }
    if (nu < 0) {
      return this.antiderivative(-nu);
    }
    let t = [...this.t];
    let c = [...this.c];
    let k = this.k;
    for (let step = 0; step < nu; step++) {
      if (k === 0) {
        return new BSpline(t, new Array<number>(c.length).fill(0), 0, this.extrapolate);
      }
      const n = c.length;
      const cNext = new Array<number>(n - 1);
      for (let i = 0; i < n - 1; i++) {
        const dt = t[i + k + 1] - t[i + 1];
        cNext[i] = dt === 0 ? 0 : (k * (c[i + 1] - c[i])) / dt;
      }
      t = t.slice(1, -1);
      c = cNext;
      k -= 1;
    }
    return new BSpline(t, c, k, this.extrapolate);
  }

  /**
   * Construct a `BSpline` representing the `nu`-th antiderivative (vanishing at `t[k]`).
   *
   * @param nu - Antiderivative order (default `1`)
   * @returns Antiderivative `BSpline`
   */
  public antiderivative(nu = 1): BSpline {
    if (!Number.isInteger(nu)) {
      throw new RangeError('BSpline.antiderivative: nu must be an integer');
    }
    if (nu === 0) {
      return new BSpline(this.t, this.c, this.k, this.extrapolate);
    }
    if (nu < 0) {
      return this.derivative(-nu);
    }
    let t = [...this.t];
    let c = [...this.c];
    let k = this.k;
    let extrap = this.extrapolate;
    for (let step = 0; step < nu; step++) {
      const n = c.length;
      const tNext = [t[0], ...t, t[t.length - 1]];
      const cNext = new Array<number>(n + 1);
      cNext[0] = 0;
      const invKp1 = 1 / (k + 1);
      for (let i = 0; i < n; i++) {
        cNext[i + 1] = cNext[i] + c[i] * (t[i + k + 1] - t[i]) * invKp1;
      }
      t = tNext;
      c = cNext;
      k += 1;
      if (extrap === 'periodic') extrap = true;
    }
    // Shift so antiderivative vanishes exactly at left domain endpoint t[k]
    const shift = evalBSplinePoint(t, c, k, t[k], true);
    if (shift !== 0) {
      for (let i = 0; i < c.length; i++) c[i] -= shift;
    }
    return new BSpline(t, c, k, extrap);
  }

  /**
   * Compute the definite integral of this B-spline over `[a, b]`.
   *
   * @param a - Lower integration limit
   * @param b - Upper integration limit
   * @param extrapolate - Optional override for extrapolation behavior
   * @returns Definite integral value
   */
  public integrate(a: number, b: number, extrapolate: ExtrapolateMode = this.extrapolate): number {
    if (typeof a !== 'number' || typeof b !== 'number') {
      throw new TypeError('BSpline.integrate: limits a and b must be numbers');
    }
    if (Number.isNaN(a) || Number.isNaN(b)) return NaN;
    if (a === b) return 0;
    const domLo = this.t[this.k];
    const domHi = this.t[this.c.length];
    if (extrapolate === false && (a < domLo || a > domHi || b < domLo || b > domHi)) {
      return NaN;
    }
    const anti = this.antiderivative(1);
    if (extrapolate === 'periodic') {
      if (!Number.isFinite(a) || !Number.isFinite(b)) return NaN;
      const period = domHi - domLo;
      const full = anti.evaluate(domHi, 0, true) - anti.evaluate(domLo, 0, true);
      const nA = Math.floor((a - domLo) / period);
      const nB = Math.floor((b - domLo) / period);
      return (
        (nB - nA) * full +
        (anti.evaluate(b - nB * period, 0, true) - anti.evaluate(a - nA * period, 0, true))
      );
    }
    return anti.evaluate(b, 0, true) - anti.evaluate(a, 0, true);
  }

  /**
   * Insert a knot `x` with multiplicity `m` via Boehm's algorithm without altering
   * the represented spline function.
   *
   * @param x - Knot value inside `[t[k], t[n]]`
   * @param m - Number of insertions (default `1`)
   * @returns Equivalent refined `BSpline`
   */
  public insertKnot(x: number, m = 1): BSpline {
    if (!Number.isInteger(m) || m < 0) {
      throw new RangeError('BSpline.insertKnot: multiplicity m must be a non-negative integer');
    }
    if (m === 0) return new BSpline(this.t, this.c, this.k, this.extrapolate);
    let t = [...this.t];
    let c = [...this.c];
    const k = this.k;

    for (let rep = 0; rep < m; rep++) {
      const n = c.length;
      // Locate largest index `j` such that t[j] <= x < t[j + 1]
      let j = k;
      if (x >= t[n]) {
        j = n - 1;
      } else {
        while (j < n - 1 && t[j + 1] <= x) j++;
      }
      const tNew = [...t.slice(0, j + 1), x, ...t.slice(j + 1)];
      const cNew = new Array<number>(n + 1);
      for (let i = 0; i <= n; i++) {
        if (i <= j - k) {
          cNew[i] = c[i];
        } else if (i >= j + 1) {
          cNew[i] = c[i - 1];
        } else {
          const denom = t[i + k] - t[i];
          const alpha = denom === 0 ? 0 : (x - t[i]) / denom;
          cNew[i] = (1 - alpha) * c[i - 1] + alpha * c[i];
        }
      }
      t = tNew;
      c = cNew;
    }
    return new BSpline(t, c, k, this.extrapolate);
  }

  /**
   * Convert this `BSpline` into an exact equivalent power-basis {@link PPoly}.
   *
   * @returns Equivalent `PPoly`
   */
  public toPPoly(): PPoly {
    const k = this.k;
    const n = this.c.length;
    const domT = this.t.slice(k, n + 1);
    const { breaks } = knt2brk(domT);
    const pieces = breaks.length - 1;
    if (pieces <= 0) {
      throw new RangeError('BSpline.toPPoly: degenerate domain with no positive-width span');
    }

    // Precompute derivatives 0 .. k
    const derivs: BSpline[] = [this];
    for (let r = 1; r <= k; r++) {
      derivs.push(derivs[r - 1].derivative(1));
    }

    const fact = new Array<number>(k + 1);
    fact[0] = 1;
    for (let r = 1; r <= k; r++) fact[r] = fact[r - 1] * r;

    const ppC: number[][] = Array.from({ length: k + 1 }, () => new Array<number>(pieces));
    for (let i = 0; i < pieces; i++) {
      const xLeft = breaks[i];
      for (let r = 0; r <= k; r++) {
        const dSpl = derivs[r];
        const dr = dSpl.k;
        const dn = dSpl.c.length;
        // Find rightmost knot index where dSpl.t[span] <= xLeft < dSpl.t[span + 1]
        let span = dr;
        while (span < dn - 1 && dSpl.t[span + 1] <= xLeft) span++;
        const val = evalBSplineRightLimit(dSpl.t, dSpl.c, dr, span, xLeft);
        ppC[k - r][i] = val / fact[r];
      }
    }
    return new PPoly(ppC, breaks, this.extrapolate);
  }

  /**
   * Convert this `BSpline` to a MATLAB-compatible {@link BForm} struct.
   *
   * @returns Equivalent `BForm`
   */
  public toBForm(): BForm {
    return {
      form: 'B-',
      knots: [...this.t],
      coefs: [...this.c],
      number: this.c.length,
      order: this.k + 1,
      dim: 1,
    };
  }

  /**
   * Construct a single B-spline basis element `B_{0, k; t}` supported on `t` (length `k + 2`),
   * matching SciPy `BSpline.basis_element(t)`.
   *
   * @param t - Non-decreasing knot sequence of length `k + 2`
   * @param extrapolate - Extrapolation mode (default `true`)
   * @returns Single basis element `BSpline`
   */
  public static basisElement(t: SplineVectorInput, extrapolate: ExtrapolateMode = true): BSpline {
    const tArr = toNumericArray('BSpline.basisElement', t, 't');
    assertNonDecreasing('BSpline.basisElement', tArr, 2, 't');
    const k = tArr.length - 2;
    // Pad with k copies on each side so domain spans [tArr[0], tArr[k+1]] with a single nonzero coeff at index k
    const fullT = [
      ...new Array<number>(k).fill(tArr[0]),
      ...tArr,
      ...new Array<number>(k).fill(tArr[tArr.length - 1]),
    ];
    const fullC = new Array<number>(2 * k + 1).fill(0);
    fullC[k] = 1;
    return new BSpline(fullT, fullC, k, extrapolate);
  }

  /**
   * Build the dense B-spline collocation design matrix `B[i][j] = B_{j, k; t}(x[i])`,
   * matching SciPy `BSpline.design_matrix(x, t, k)`.
   *
   * @param x - Evaluation sites
   * @param t - Non-decreasing knot sequence
   * @param k - Spline degree
   * @returns Design matrix of shape `[x.length, t.length - k - 1]`
   */
  public static designMatrix(x: SplineVectorInput, t: SplineVectorInput, k: number): number[][] {
    const xs = toNumericArray('BSpline.designMatrix', x, 'x');
    const tArr = toNumericArray('BSpline.designMatrix', t, 't');
    assertNonDecreasing('BSpline.designMatrix', tArr, 2 * k + 2, 't');
    const n = tArr.length - k - 1;
    const order = k + 1;
    const mat: number[][] = Array.from({ length: xs.length }, () => new Array<number>(n).fill(0));
    for (let i = 0; i < xs.length; i++) {
      const { span, values } = evalBSplineBasisOrder(tArr, order, xs[i]);
      for (let j = 0; j < order; j++) {
        const col = span - k + j;
        if (col >= 0 && col < n) mat[i][col] = values[j];
      }
    }
    return mat;
  }

  /**
   * Convert a power-basis {@link PPoly} into an exact {@link BSpline}.
   *
   * Detects the continuity order at each interior breakpoint automatically and builds
   * a minimal-multiplicity B-spline matching the piecewise polynomial exactly.
   *
   * @param pp - Power-basis piecewise polynomial
   * @returns Equivalent `BSpline`
   */
  public static fromPowerBasis(pp: PPoly): BSpline {
    const order = pp.order;
    const k = order - 1;
    const breaks = pp.x;
    const m = pp.pieces;

    // Determine interior knot multiplicities from smoothness across each interior break
    const innerMults: number[] = [];
    const derivs: PPoly[] = [pp];
    for (let r = 1; r < order; r++) derivs.push(derivs[r - 1].derivative(1));

    for (let i = 1; i < m; i++) {
      const b = breaks[i];
      let smooth = 0;
      for (let r = 0; r < order - 1; r++) {
        const dp = derivs[r];
        const dxLeft = b - breaks[i - 1];
        let vLeft = 0;
        for (let row = 0; row < dp.c.length; row++) vLeft = vLeft * dxLeft + dp.c[row][i - 1];
        const vRight = dp.c[dp.c.length - 1][i];
        const scale = Math.max(1, Math.abs(vLeft), Math.abs(vRight));
        if (Math.abs(vLeft - vRight) <= 1e-9 * scale) {
          smooth++;
        } else {
          break;
        }
      }
      innerMults.push(Math.max(1, order - smooth));
    }

    const t = augknt(breaks, order, innerMults);
    // Build strictly distinct collocation sites strictly inside each span (or Greville sites perturbed off discontinuous knots)
    const sites = aveknt(t, order);
    // Ensure uniqueness of sites if any multiplicity === order (discontinuous break)
    for (let i = 1; i < sites.length; i++) {
      if (sites[i] <= sites[i - 1]) {
        const eps = 1e-8 * Math.max(1, breaks[m] - breaks[0]);
        sites[i - 1] = Math.max(breaks[0], sites[i - 1] - eps);
        sites[i] = Math.min(breaks[m], sites[i] + eps);
      }
    }
    const A = BSpline.designMatrix(sites, t, k);
    const rhs = sites.map((s) => pp.evaluate(s, 0, true));
    const c = solveDenseLinear(A, rhs, 'BSpline.fromPowerBasis');
    return new BSpline(t, c, k, pp.extrapolate);
  }
}

/** Options for {@link make_interp_spline}. */
export interface MakeInterpSplineOptions {
  /** Explicit knot vector `t` (overrides automatic knot selection). */
  t?: SplineVectorInput;
  /** Boundary condition (SciPy `bc_type`, default `'not-a-knot'` for cubic). */
  bc_type?: CubicSplineBC | null;
  /** CamelCase alias for `bc_type`. */
  bcType?: CubicSplineBC | null;
}

/**
 * Compute the interpolating B-spline of degree `k` through `(x, y)`
 * (SciPy `scipy.interpolate.make_interp_spline` parity).
 *
 * Matches SciPy 1.18.1 knot conventions:
 * - `k = 0`: piecewise constant right-continuous step spline.
 * - `k = 1`: linear B-spline with knots `[x0, x0, x1, ..., xN, xN]`.
 * - `k = 2`: quadratic B-spline with midpoint interior knots `0.5 * (x[1..n-3] + x[2..n-2])`.
 * - `k = 3` (default): not-a-knot cubic B-spline with knots `[x0^4, x[2..n-3], xN^4]`,
 *   or exact boundary-conditioned cubic B-spline when `bc_type` is supplied.
 * - Higher odd `k`: not-a-knot interior knots `x[(k+1)/2 .. n - (k+1)/2 - 1]`.
 *
 * @param x - Strictly increasing x-coordinates
 * @param y - Corresponding y-values
 * @param k - Spline degree (default `3`)
 * @param options - Optional explicit knot vector `t` and/or `bc_type`
 * @returns Interpolating {@link BSpline}
 */
export function make_interp_spline(
  x: SplineVectorInput,
  y: SplineVectorInput,
  k = 3,
  options: MakeInterpSplineOptions = {}
): BSpline {
  const xs = toNumericArray('make_interp_spline', x, 'x');
  const ys = toNumericArray('make_interp_spline', y, 'y');
  if (xs.length !== ys.length) {
    throw new RangeError('make_interp_spline: x and y must have the same length');
  }
  if (typeof k !== 'number' || !Number.isInteger(k) || k < 0) {
    throw new RangeError('make_interp_spline: degree k must be a non-negative integer');
  }
  assertStrictIncreasing('make_interp_spline', xs, Math.max(2, k + 1), 'x');
  assertFiniteArray('make_interp_spline', ys, 'y');

  const n = xs.length;
  const bc = options.bc_type ?? options.bcType ?? null;

  if (options.t !== undefined) {
    const tArr = toNumericArray('make_interp_spline', options.t, 't');
    assertNonDecreasing('make_interp_spline', tArr, n + k + 1, 't');
    const A = BSpline.designMatrix(xs, tArr, k);
    const c = solveDenseLinear(A, ys, 'make_interp_spline');
    return new BSpline(tArr, c, k, true);
  }

  if (k === 0) {
    const t = [...xs, xs[n - 1]];
    return new BSpline(t, ys, 0, true);
  }

  if (k === 1) {
    const t = [xs[0], ...xs, xs[n - 1]];
    return new BSpline(t, ys, 1, true);
  }

  if (k === 3 && bc !== null && bc !== 'not-a-knot' && bc !== 'cubic') {
    const pp = buildCubicSplinePPoly(xs, ys, bc, undefined, 'make_interp_spline');
    return BSpline.fromPowerBasis(pp);
  }

  // Construct SciPy-standard knot sequence of length n + k + 1
  const t: number[] = [];
  for (let i = 0; i <= k; i++) t.push(xs[0]);
  if (k % 2 === 1) {
    const half = (k + 1) / 2;
    for (let i = half; i < n - half; i++) t.push(xs[i]);
  } else {
    // Even degree: midpoint interior knots (matches SciPy k=2: 0.5*(x[1..n-3]+x[2..n-2]))
    const offset = k / 2;
    const numInterior = n - k - 1;
    for (let i = 0; i < numInterior; i++) {
      t.push(0.5 * (xs[i + offset] + xs[i + offset + 1]));
    }
  }
  for (let i = 0; i <= k; i++) t.push(xs[n - 1]);

  const A = BSpline.designMatrix(xs, t, k);
  const c = solveDenseLinear(A, ys, 'make_interp_spline');
  return new BSpline(t, c, k, true);
}

/** Options for {@link splrep}. */
export interface SplrepOptions {
  /** Positive point weights (default all `1`). */
  w?: SplineVectorInput;
  /** Left domain bound (default `x[0]`). */
  xb?: number;
  /** Right domain bound (default `x[x.length - 1]`). */
  xe?: number;
  /** Spline degree `1 <= k <= 5` (default `3`). */
  k?: number;
  /** FITPACK task flag: `0` (default) finds the knots, `-1` uses the interior knots `t`. */
  task?: number;
  /**
   * Smoothing condition `sum((w * (y - g(x)))^2) <= s`. The default is `0` without weights
   * and `m - sqrt(2 m)` for `m` weighted points.
   */
  s?: number;
  /** Interior knots of a least-squares spline; they imply `task: -1`. */
  t?: SplineVectorInput;
  /** Periodic flag (default `false`). */
  per?: boolean;
}

/** Weighted least-squares coefficients on the knots `t`. */
function fitOnKnots(
  xs: readonly number[],
  ys: readonly number[],
  ws: readonly number[],
  t: readonly number[],
  k: number,
  fnName: string
): number[] {
  const problem: SmoothingProblem = {
    fnName,
    x: xs,
    y: [ys],
    w: ws,
    xb: t[k],
    xe: t[t.length - k - 1],
    k,
    s: 0,
    nest: t.length,
    periodic: false,
    rule: 'proportional',
  };
  return leastSquaresSpline(problem, t).fit.c[0];
}

/** Compute weighted residual sum of squares `sum_i (w_i * (y_i - g(x_i)))^2`. */
function weightedResidual(
  xs: readonly number[],
  ys: readonly number[],
  ws: readonly number[],
  t: readonly number[],
  c: readonly number[],
  k: number
): number {
  let rss = 0;
  for (let i = 0; i < xs.length; i++) {
    const diff = ws[i] * (ys[i] - evalBSplinePoint(t, c, k, xs[i], true));
    rss += diff * diff;
  }
  return rss;
}

/**
 * Find the B-spline representation `{ t, c, k }` of a 1-D curve (SciPy `scipy.interpolate.splrep`).
 *
 * - With `s = 0` (default when `w` is not provided), constructs an exact interpolating B-spline
 *   (not-a-knot for cubic, matching SciPy `splrep(x, y, s=0)`).
 * - With `t` specified (or `task = -1`), computes the weighted least-squares B-spline on those knots.
 * - With `s > 0`, uses the FITPACK algorithm `curfit`: knots are added where the residual is
 *   largest until `sum_i (w_i * (y_i - g(x_i)))^2 <= s`, then the jumps of the highest derivative
 *   are reduced until that sum equals `s` within the relative tolerance `0.001` of FITPACK.
 * - With `per`, the spline is closed with the period `x[m - 1] - x[0]` (FITPACK `percur`); the
 *   last value of `y` is replaced by the first one.
 *
 * @param x - Increasing x-coordinates; for a fit (`s > 0` or `t`) equal values are possible
 * @param y - Corresponding y-values
 * @param options - FITPACK options (`w`, `xb`, `xe`, `k`, `task`, `s`, `t`, `per`)
 * @returns Fitted {@link BSplineTuple} `{ t, c, k }`
 */
export function splrep(
  x: SplineVectorInput,
  y: SplineVectorInput,
  options: SplrepOptions = {}
): BSplineTuple {
  const xs = toNumericArray('splrep', x, 'x');
  const ys = toNumericArray('splrep', y, 'y');
  if (xs.length !== ys.length) {
    throw new RangeError('splrep: x and y must have the same length');
  }
  const k = options.k ?? 3;
  if (!Number.isInteger(k) || k < 1 || k > 5) {
    throw new RangeError('splrep: degree k must be an integer in [1, 5]');
  }
  const task = options.task ?? 0;
  if (task === 1) {
    throw new RangeError(
      'splrep: task 1 continues a stored fit; use UnivariateSpline.setSmoothingFactor'
    );
  }
  if (task !== 0 && task !== -1) throw new RangeError('splrep: task must be 0 or -1');
  if (task === -1 && options.t === undefined) {
    throw new RangeError('splrep: task -1 needs the interior knots t');
  }
  const closed = options.per === true;
  const fitsKnots = options.t !== undefined;
  const s = options.s ?? (options.w === undefined ? 0 : xs.length - Math.sqrt(2 * xs.length));
  if (!Number.isFinite(s) || s < 0) {
    throw new RangeError('splrep: smoothing factor s must be a finite non-negative number');
  }
  // Repeated abscissae are possible for a fit, not for interpolation (as in SciPy).
  if (closed || (!fitsKnots && s === 0)) assertStrictIncreasing('splrep', xs, k + 1, 'x');
  else assertNonDecreasing('splrep', xs, k + 1, 'x');
  assertFiniteArray('splrep', ys, 'y');

  const n = xs.length;
  const ws =
    options.w !== undefined
      ? toNumericArray('splrep', options.w, 'w')
      : new Array<number>(n).fill(1);
  if (ws.length !== n) {
    throw new RangeError('splrep: weight vector w must match x.length');
  }
  for (let i = 0; i < n; i++) {
    if (!Number.isFinite(ws[i]) || ws[i] <= 0) {
      throw new RangeError('splrep: weights must be positive finite numbers');
    }
  }

  const xb = options.xb ?? xs[0];
  const xe = options.xe ?? xs[n - 1];
  if (xb > xs[0] || xe < xs[n - 1]) {
    throw new RangeError('splrep: [xb, xe] must contain all x data points');
  }

  const problem: SmoothingProblem = {
    fnName: 'splrep',
    x: xs,
    // The last value of a closed curve is replaced by the first one (FITPACK percur).
    y: [closed ? [...ys.slice(0, n - 1), ys[0]] : ys],
    w: ws,
    xb: closed ? xs[0] : xb,
    xe: closed ? xs[n - 1] : xe,
    k,
    s,
    nest: Math.max(closed ? n + 2 * k : n + k + 1, 2 * k + 3),
    periodic: closed,
    rule: 'proportional',
  };

  if (options.t !== undefined) {
    const inner = toNumericArray('splrep', options.t, 't');
    assertStrictIncreasing('splrep', [problem.xb, ...inner, problem.xe], 2, 't');
    const knots = closed
      ? periodicKnots(inner, problem.xb, problem.xe, k)
      : clampedKnots(inner, problem.xb, problem.xe, k);
    checkSplineKnots('splrep', xs, knots, k, closed);
    return { t: knots, c: leastSquaresSpline(problem, knots).fit.c[0], k };
  }
  if (s === 0 && closed && k === 3) {
    const pp = buildCubicSplinePPoly(xs, ys, 'periodic', 'periodic', 'splrep');
    return BSpline.fromPowerBasis(pp).tck;
  }
  if (s === 0 && !closed) {
    const spl = make_interp_spline(xs, ys, k);
    if (xb === xs[0] && xe === xs[n - 1]) return spl.tck;
    const t = spl.t.map((v, i) => (i <= k ? xb : i >= spl.t.length - k - 1 ? xe : v));
    return make_interp_spline(xs, ys, k, { t }).tck;
  }
  const { t, c } = fitSmoothingSpline(problem);
  return { t, c: c[0], k };
}

/** Accepted spline tuple formats for {@link splev}. */
export type TckInput =
  BSplineTuple | BSpline | readonly [SplineVectorInput, SplineVectorInput, number];

/**
 * Evaluate a B-spline or its `der`-th derivative (SciPy `scipy.interpolate.splev`).
 *
 * Out-of-bounds mode `ext`:
 * - `0` (default): extrapolate using boundary polynomial piece
 * - `1`: return `0`
 * - `2`: throw `RangeError`
 * - `3`: return boundary value (`S(t[k])` or `S(t[n])`)
 *
 * @param x - Query point or vector of query points
 * @param tck - `{ t, c, k }` tuple, `[t, c, k]` tuple, or {@link BSpline}
 * @param der - Derivative order (default `0`)
 * @param ext - Out-of-bounds mode `0 | 1 | 2 | 3` (default `0`)
 * @returns Evaluated scalar or array
 */
export function splev(x: number, tck: TckInput, der?: number, ext?: 0 | 1 | 2 | 3): number;
export function splev(
  x: SplineVectorInput,
  tck: TckInput,
  der?: number,
  ext?: 0 | 1 | 2 | 3
): number[];
export function splev(
  x: number | SplineVectorInput,
  tck: TckInput,
  der = 0,
  ext: 0 | 1 | 2 | 3 = 0
): number | number[] {
  let spl: BSpline;
  if (tck instanceof BSpline) {
    spl = tck;
  } else if (Array.isArray(tck) && tck.length === 3) {
    spl = new BSpline(tck[0], tck[1], tck[2], true);
  } else if (tck !== null && typeof tck === 'object' && 't' in tck && 'c' in tck && 'k' in tck) {
    spl = new BSpline(tck.t, tck.c, tck.k, true);
  } else {
    throw new TypeError('splev: tck must be a BSpline, { t, c, k } object, or [t, c, k] tuple');
  }
  if (!Number.isInteger(der) || der < 0) {
    throw new RangeError('splev: derivative order der must be a non-negative integer');
  }

  const active = der > 0 ? spl.derivative(der) : spl;
  const domLo = spl.t[spl.k];
  const domHi = spl.t[spl.c.length];

  const evalOne = (q: number): number => {
    if (Number.isNaN(q)) return NaN;
    if (q < domLo || q > domHi) {
      if (ext === 1) return 0;
      if (ext === 2) {
        throw new RangeError(`splev: query ${q} is outside domain [${domLo}, ${domHi}]`);
      }
      if (ext === 3) {
        return active.evaluate(q < domLo ? domLo : domHi, 0, true);
      }
    }
    return active.evaluate(q, 0, true);
  };

  if (typeof x === 'number') return evalOne(x);
  const pts = toNumericArray('splev', x, 'x');
  return pts.map(evalOne);
}

/** Options for {@link UnivariateSpline}. */
export interface UnivariateSplineOptions {
  /** Positive weights (default all `1`). */
  w?: SplineVectorInput;
  /** Domain `[xb, xe]` (default `[x[0], x[n-1]]`). */
  bbox?: readonly [number, number];
  /** Spline degree `1 <= k <= 5` (default `3`). */
  k?: number;
  /** Bound on `sum((w * (y - g(x)))^2)`; `0` interpolates (default: the number of points). */
  s?: number;
  /** Extrapolation mode (`0 | 1 | 2 | 3` or `'extrapolate' | 'zeros' | 'raise' | 'const'`). */
  ext?: 0 | 1 | 2 | 3 | 'extrapolate' | 'zeros' | 'raise' | 'const';
}

function normalizeExt(ext: UnivariateSplineOptions['ext']): 0 | 1 | 2 | 3 {
  if (ext === undefined || ext === 0 || ext === 'extrapolate') return 0;
  if (ext === 1 || ext === 'zeros') return 1;
  if (ext === 2 || ext === 'raise') return 2;
  if (ext === 3 || ext === 'const') return 3;
  throw new RangeError(`UnivariateSpline: invalid ext mode '${String(ext)}'`);
}

/**
 * 1-D smoothing spline fit to a given set of data points
 * (SciPy `scipy.interpolate.UnivariateSpline` parity).
 *
 * @example
 * const sp = new UnivariateSpline([0, 1, 2, 3, 4], [0, 1, 4, 9, 16], { k: 3, s: 0 });
 * sp.evaluate(2.5); // 6.25
 * sp.integral(0, 4); // 64/3
 */
export class UnivariateSpline {
  private readonly xs: number[];
  private readonly ys: number[];
  private readonly ws: number[];
  private readonly bbox: readonly [number, number];
  private readonly k: number;
  private readonly ext: 0 | 1 | 2 | 3;
  /** Knot limit that the last fit has reached; {@link setSmoothingFactor} starts with it. */
  private nest: number | undefined;
  /** The fitted spline; subclasses with another fitting rule replace it. */
  protected spl: BSpline;

  /**
   * Construct a 1-D smoothing spline.
   *
   * @param x - Increasing x-coordinates; equal values are possible when `s > 0`
   * @param y - Corresponding y-values
   * @param options - Weights, bounding box, degree `k`, smoothing factor `s`, and `ext`
   */
  public constructor(
    x: SplineVectorInput,
    y: SplineVectorInput,
    options: UnivariateSplineOptions = {}
  ) {
    this.xs = toNumericArray('UnivariateSpline', x, 'x');
    this.ys = toNumericArray('UnivariateSpline', y, 'y');
    const n = this.xs.length;
    this.ws =
      options.w !== undefined
        ? toNumericArray('UnivariateSpline', options.w, 'w')
        : new Array<number>(n).fill(1);
    this.k = options.k ?? 3;
    this.bbox = options.bbox ?? [this.xs[0], this.xs[n - 1]];
    this.ext = normalizeExt(options.ext);
    this.spl = this.refit(options.s ?? n);
  }

  /** Check the data and fit with the smoothing factor `s`. */
  private refit(s: number): BSpline {
    const fnName = 'UnivariateSpline';
    const { xs, ys, ws, k } = this;
    const [xb, xe] = this.bbox;
    if (xs.length !== ys.length || xs.length !== ws.length) {
      throw new RangeError(`${fnName}: x, y and w must have the same length`);
    }
    if (!Number.isInteger(k) || k < 1 || k > 5) {
      throw new RangeError(`${fnName}: degree k must be an integer in [1, 5]`);
    }
    if (typeof s !== 'number' || !Number.isFinite(s) || s < 0) {
      throw new RangeError(`${fnName}: smoothing factor s must be a finite non-negative number`);
    }
    if (s === 0) assertStrictIncreasing(fnName, xs, k + 1, 'x');
    else assertNonDecreasing(fnName, xs, k + 1, 'x');
    assertFiniteArray(fnName, xs, 'x');
    assertFiniteArray(fnName, ys, 'y');
    if (ws.some((v) => !Number.isFinite(v) || v <= 0)) {
      throw new RangeError(`${fnName}: weights must be positive finite numbers`);
    }
    if (!(xb <= xs[0] && xe >= xs[xs.length - 1] && xb < xe)) {
      throw new RangeError(`${fnName}: bbox must contain all x data points`);
    }
    const fit = fitUnivariateSpline(
      {
        fnName,
        x: xs,
        y: [ys],
        w: ws,
        xb,
        xe,
        k,
        s,
        nest: 0,
        periodic: false,
        rule: 'proportional',
      },
      this.nest
    );
    this.nest = fit.nest;
    return new BSpline(fit.t, fit.c[0], k, true);
  }

  /** Evaluate the spline or its `nu`-th derivative at scalar or vector `x`. */
  public evaluate(x: number, nu?: number): number;
  public evaluate(x: SplineVectorInput, nu?: number): number[];
  public evaluate(x: number | SplineVectorInput, nu = 0): number | number[] {
    if (typeof x === 'number') return splev(x, this.spl, nu, this.ext);
    return splev(x, this.spl, nu, this.ext);
  }

  /** Return all derivatives `[S(x), S'(x), ..., S^(k)(x)]` at scalar `x`. */
  public derivatives(x: number): number[] {
    const out = new Array<number>(this.k + 1);
    for (let r = 0; r <= this.k; r++) {
      out[r] = splev(x, this.spl, r, this.ext);
    }
    return out;
  }

  /** Return the `n`-th derivative as a {@link BSpline}. */
  public derivative(n = 1): BSpline {
    return this.spl.derivative(n);
  }

  /** Return the `n`-th antiderivative as a {@link BSpline}. */
  public antiderivative(n = 1): BSpline {
    return this.spl.antiderivative(n);
  }

  /** Compute the definite integral over `[a, b]`. */
  public integral(a: number, b: number): number {
    return this.spl.integrate(a, b, this.ext === 0 ? true : false);
  }

  /** Return all real roots inside the spline domain. */
  public roots(): number[] {
    return this.spl.toPPoly().roots(false, false);
  }

  /** Return the unique interior and boundary knots. */
  public getKnots(): number[] {
    const domT = this.spl.t.slice(this.k, this.spl.c.length + 1);
    return knt2brk(domT).breaks;
  }

  /** Return the B-spline coefficients. */
  public getCoeffs(): number[] {
    return [...this.spl.c];
  }

  /** Return the weighted sum of squared residuals. */
  public getResidual(): number {
    return weightedResidual(this.xs, this.ys, this.ws, this.spl.t, this.spl.c, this.k);
  }

  /** Refit the spline with a new smoothing factor `s`. */
  public setSmoothingFactor(s: number): void {
    this.spl = this.refit(s);
  }
}

/**
 * Construct a MATLAB B-form spline (`spmak`).
 *
 * Supports 1-D scalar (`coefs: number[]`), 1-D vector-valued (`coefs: number[][]` of shape `[dim, n]`),
 * and 2-D tensor-product (`knots: [tx, ty], coefs: number[][]`) splines.
 *
 * @param knots - Knot vector (1-D) or pair `[tx, ty]` (2-D)
 * @param coefs - B-spline control coefficients
 * @returns A {@link BForm} or {@link BForm2D}
 */
export function spmak(
  knots: SplineVectorInput,
  coefs: SplineVectorInput | readonly (readonly number[])[]
): BForm;
export function spmak(
  knots: readonly [SplineVectorInput, SplineVectorInput],
  coefs: readonly (readonly number[])[]
): BForm2D;
export function spmak(
  knots: SplineVectorInput | readonly [SplineVectorInput, SplineVectorInput],
  coefs: SplineVectorInput | readonly (readonly number[])[]
): BForm | BForm2D {
  if (Array.isArray(knots) && knots.length === 2 && isNumericSequence(knots[0])) {
    const tx = toNumericArray('spmak', knots[0], 'knots[0]');
    const ty = toNumericArray('spmak', knots[1], 'knots[1]');
    assertNonDecreasing('spmak', tx, 2, 'knots[0]');
    assertNonDecreasing('spmak', ty, 2, 'knots[1]');
    const cMat = toNumericMatrix('spmak', coefs, 'coefs');
    const nx = cMat.length;
    const ny = cMat[0]?.length ?? 0;
    const ox = tx.length - nx;
    const oy = ty.length - ny;
    if (ox < 1 || oy < 1) {
      throw new RangeError('spmak: knot lengths must exceed coefficient dimensions');
    }
    return {
      form: 'B-2d',
      knots: [tx, ty],
      coefs: cMat,
      number: [nx, ny],
      order: [ox, oy],
      dim: 1,
    };
  }

  const t = toNumericArray('spmak', knots, 'knots');
  assertNonDecreasing('spmak', t, 2, 'knots');
  if (Array.isArray(coefs) && coefs.length > 0 && Array.isArray(coefs[0])) {
    const mat = toNumericMatrix('spmak', coefs, 'coefs');
    const dim = mat.length;
    const n = mat[0].length;
    const order = t.length - n;
    if (order < 1) {
      throw new RangeError('spmak: knots.length must exceed coefs column count');
    }
    return { form: 'B-', knots: t, coefs: mat, number: n, order, dim };
  }
  const c = toNumericArray('spmak', coefs, 'coefs');
  assertFiniteArray('spmak', c, 'coefs');
  const n = c.length;
  const order = t.length - n;
  if (order < 1) {
    throw new RangeError('spmak: knots.length must exceed coefs.length');
  }
  return { form: 'B-', knots: t, coefs: c, number: n, order, dim: 1 };
}

/**
 * MATLAB B-spline interpolation (`spapi`).
 *
 * Accepts either a spline order `k` (choosing knots via {@link aptknt}) or an explicit
 * knot vector `t`, in 1-D or 2-D tensor-product form.
 *
 * @param knotsOrOrder - Spline order `k` (`degree + 1`), explicit knot vector `t`, or 2-D `[kx, ky]` / `[tx, ty]`
 * @param x - Strictly increasing data sites (1-D) or `[xs, ys]` (2-D)
 * @param y - Corresponding values (1-D) or `z[i][j]` matrix (2-D)
 * @returns Interpolating {@link BForm} or {@link BForm2D}
 */
export function spapi(
  knotsOrOrder: number | SplineVectorInput,
  x: SplineVectorInput,
  y: SplineVectorInput
): BForm;
export function spapi(
  knotsOrOrder: readonly [number | SplineVectorInput, number | SplineVectorInput],
  x: readonly [SplineVectorInput, SplineVectorInput],
  y: readonly (readonly number[])[]
): BForm2D;
export function spapi(
  knotsOrOrder:
    number | SplineVectorInput | readonly [number | SplineVectorInput, number | SplineVectorInput],
  x: SplineVectorInput | readonly [SplineVectorInput, SplineVectorInput],
  y: SplineVectorInput | readonly (readonly number[])[]
): BForm | BForm2D {
  if (Array.isArray(x) && x.length === 2 && isNumericSequence(x[0])) {
    const xs = toNumericArray('spapi', x[0], 'x[0]');
    const ys = toNumericArray('spapi', x[1], 'x[1]');
    assertStrictIncreasing('spapi', xs, 2, 'x[0]');
    assertStrictIncreasing('spapi', ys, 2, 'x[1]');
    const Z = toNumericMatrix('spapi', y, 'z');
    if (Z.length !== xs.length || Z.some((r) => r.length !== ys.length)) {
      throw new RangeError('spapi: 2-D z shape must match [x.length, y.length]');
    }
    const pair = knotsOrOrder as readonly [number | SplineVectorInput, number | SplineVectorInput];
    const tx =
      typeof pair[0] === 'number' ? aptknt(xs, pair[0]) : toNumericArray('spapi', pair[0], 'tx');
    const ty =
      typeof pair[1] === 'number' ? aptknt(ys, pair[1]) : toNumericArray('spapi', pair[1], 'ty');
    const kx = tx.length - xs.length - 1;
    const ky = ty.length - ys.length - 1;
    const Ax = BSpline.designMatrix(xs, tx, kx);
    const Ay = BSpline.designMatrix(ys, ty, ky);

    // First solve along y for each x_i: Ay * temp[i] = Z[i]
    const temp: number[][] = xs.map((_, i) => solveDenseLinear(Ay, Z[i], 'spapi'));
    // Then solve along x for each y-basis index j
    const coefs: number[][] = Array.from({ length: xs.length }, () => new Array<number>(ys.length));
    for (let j = 0; j < ys.length; j++) {
      const col = temp.map((r) => r[j]);
      const solved = solveDenseLinear(Ax, col, 'spapi');
      for (let i = 0; i < xs.length; i++) coefs[i][j] = solved[i];
    }
    return spmak([tx, ty], coefs);
  }

  const xs = toNumericArray('spapi', x, 'x');
  const ys = toNumericArray('spapi', y, 'y');
  if (xs.length !== ys.length) {
    throw new RangeError('spapi: x and y must have the same length');
  }
  assertStrictIncreasing('spapi', xs, 2, 'x');
  assertFiniteArray('spapi', ys, 'y');

  const t =
    typeof knotsOrOrder === 'number'
      ? aptknt(xs, knotsOrOrder)
      : toNumericArray('spapi', knotsOrOrder, 'knots');
  const k = t.length - xs.length - 1;
  if (k < 0) {
    throw new RangeError('spapi: knot vector too short for data length');
  }
  const A = BSpline.designMatrix(xs, t, k);
  const c = solveDenseLinear(A, ys, 'spapi');
  return spmak(t, c);
}

/**
 * MATLAB weighted least-squares B-spline approximation (`spap2`).
 *
 * @param knotsOrPieces - Number of polynomial pieces `l`, or an explicit knot sequence `t`
 * @param k - Spline order (`degree + 1 >= 1`)
 * @param x - Data x-coordinates
 * @param y - Data y-values
 * @param w - Optional positive weights of `sum_j w[j] (y[j] - f(x[j]))^2` (default all `1`)
 * @returns Fitted {@link BForm}
 */
export function spap2(
  knotsOrPieces: number | SplineVectorInput,
  k: number,
  x: SplineVectorInput,
  y: SplineVectorInput,
  w?: SplineVectorInput
): BForm {
  if (typeof k !== 'number' || !Number.isInteger(k) || k < 1) {
    throw new RangeError('spap2: order k must be a positive integer');
  }
  const xs = toNumericArray('spap2', x, 'x');
  const ys = toNumericArray('spap2', y, 'y');
  if (xs.length !== ys.length || xs.length < k) {
    throw new RangeError(`spap2: need at least k=${k} matching (x, y) data points`);
  }
  assertFiniteArray('spap2', xs, 'x');
  assertFiniteArray('spap2', ys, 'y');

  // Sort by x
  const idx = xs.map((_, i) => i).sort((a, b) => xs[a] - xs[b]);
  const sx = idx.map((i) => xs[i]);
  const sy = idx.map((i) => ys[i]);
  const weights = w === undefined ? xs.map(() => 1) : toNumericArray('spap2', w, 'w');
  if (weights.length !== xs.length || weights.some((v) => !Number.isFinite(v) || v <= 0)) {
    throw new RangeError('spap2: w must hold one positive finite weight for each data point');
  }
  // MATLAB weights the squares: sum_j w(j) (y(j) - f(x(j)))^2.
  const ws = idx.map((i) => Math.sqrt(weights[i]));

  let t: number[];
  if (typeof knotsOrPieces === 'number') {
    if (!Number.isInteger(knotsOrPieces) || knotsOrPieces < 1) {
      throw new RangeError('spap2: piece count l must be a positive integer');
    }
    const l = knotsOrPieces;
    const brk: number[] = [sx[0]];
    for (let j = 1; j < l; j++) {
      // Quantile-based interior breakpoints (matching MATLAB spap2's data-driven knot placement)
      const pos = (j * (sx.length - 1)) / l;
      const lo = Math.floor(pos);
      const frac = pos - lo;
      brk.push(sx[lo] + frac * (sx[Math.min(sx.length - 1, lo + 1)] - sx[lo]));
    }
    brk.push(sx[sx.length - 1]);
    t = augknt(brk, k);
  } else {
    t = toNumericArray('spap2', knotsOrPieces, 'knots');
    assertNonDecreasing('spap2', t, 2 * k, 'knots');
  }

  const deg = k - 1;
  const c = fitOnKnots(sx, sy, ws, t, deg, 'spap2');
  return spmak(t, c);
}

/** Result of MATLAB smoothing spline {@link spaps}. */
export interface SpapsResult {
  /** Fitted smoothing spline in B-form, of order `2 m`. */
  sp: BForm;
  /** Smoothed values evaluated at the input `x` sites. */
  values: number[];
  /**
   * Smoothing parameter: `sp` minimises `rho E(f) + int (D^m f)^2 dx`. `Infinity` for
   * interpolation, `0` when a polynomial of degree `m - 1` satisfies the tolerance.
   */
  rho: number;
}

/**
 * MATLAB smoothing spline (`spaps`), minimizing `int (D^m f)^2 dx` subject to
 * weighted squared residual `E(f) = sum_i w_i (y_i - f(x_i))^2 <= tol`.
 *
 * Supports `m = 1` (linear, order 2), `m = 2` (cubic, order 4, default), and `m = 3` (quintic, order 6).
 * The result is a natural spline with knots at all sites. The default weights are those of
 * the trapezoidal rule, so that `E(f)` approximates the integral of `(y - f)^2`.
 *
 * @param x - Strictly increasing data sites
 * @param y - Data values
 * @param tol - Error tolerance: `0` gives the natural interpolating spline, a negative number
 *   gives the smoothing parameter directly, `rho = -tol`
 * @param w - Optional positive weights (default trapezoidal rule)
 * @param m - Roughness derivative order `1 | 2 | 3` (default `2`, cubic)
 * @returns `{ sp, values, rho }`
 *
 * @example
 * const { sp, rho } = spaps([0, 1, 2, 3, 4], [0.1, 0.9, 4.2, 8.9, 16.1], 0.05);
 */
export function spaps(
  x: SplineVectorInput,
  y: SplineVectorInput,
  tol: number,
  w?: SplineVectorInput,
  m: 1 | 2 | 3 = 2
): SpapsResult {
  if (typeof tol !== 'number' || !Number.isFinite(tol)) {
    throw new RangeError('spaps: tol must be a finite number');
  }
  if (m !== 1 && m !== 2 && m !== 3) {
    throw new RangeError('spaps: roughness order m must be 1, 2, or 3');
  }
  const xs = toNumericArray('spaps', x, 'x');
  const ys = toNumericArray('spaps', y, 'y');
  if (xs.length !== ys.length) {
    throw new RangeError('spaps: x and y must have the same length');
  }
  assertStrictIncreasing('spaps', xs, m + 1, 'x');
  assertFiniteArray('spaps', ys, 'y');

  const n = xs.length;
  const weights =
    w !== undefined
      ? toNumericArray('spaps', w, 'w')
      : xs.map((_, i) => (xs[Math.min(i + 1, n - 1)] - xs[Math.max(i - 1, 0)]) / 2);
  if (weights.length !== n) {
    throw new RangeError('spaps: weights w must match x.length');
  }
  if (weights.some((v) => !Number.isFinite(v) || v <= 0)) {
    throw new RangeError('spaps: weights must be positive finite numbers');
  }
  const goal = tol < 0 ? { rho: -tol } : { bound: tol };
  const { t, c, values, rho } = variationalSpline(xs, ys, weights, m, goal, 'spaps');
  return { sp: spmak(t, c), values, rho };
}

/**
 * Uniform B-spline subdivision curve (MATLAB `spcrv`).
 *
 * Generates a smooth curve approximating control polygon `c` via Lane-Riesenfeld
 * midpoint subdivision of order `k` (default `4`, cubic) until at least `maxpnt`
 * points (default `100`) are produced.
 *
 * Accepts `c` as `[nPoints, dim]` array of control points (e.g. `[[0, 0], [1, 2], [2, 0]]`)
 * or 1-D vector `number[]`.
 *
 * @param c - Control points (`number[][]` or `number[]`)
 * @param k - Spline order (`>= 2`, default `4`)
 * @param maxpnt - Minimum number of output curve points (default `100`)
 * @returns Subdivided curve points (`number[][]` or `number[]`)
 */
export function spcrv(c: readonly (readonly number[])[], k?: number, maxpnt?: number): number[][];
export function spcrv(c: SplineVectorInput, k?: number, maxpnt?: number): number[];
export function spcrv(
  c: SplineVectorInput | readonly (readonly number[])[],
  k = 4,
  maxpnt = 100
): number[] | number[][] {
  if (typeof k !== 'number' || !Number.isInteger(k) || k < 2) {
    throw new RangeError('spcrv: order k must be an integer >= 2');
  }
  if (typeof maxpnt !== 'number' || !Number.isInteger(maxpnt) || maxpnt < 2) {
    throw new RangeError('spcrv: maxpnt must be an integer >= 2');
  }

  const is1D = Array.isArray(c) && (c.length === 0 || typeof c[0] === 'number');
  let pts: number[][];
  if (is1D || c instanceof Float64Array) {
    const arr = toNumericArray('spcrv', c, 'c');
    assertFiniteArray('spcrv', arr, 'c');
    pts = arr.map((v) => [v]);
  } else {
    pts = toNumericMatrix('spcrv', c, 'c');
    for (const p of pts) assertFiniteArray('spcrv', p, 'c');
  }

  if (pts.length < 2) {
    throw new RangeError('spcrv: need at least 2 control points');
  }
  const dim = pts[0].length;
  let curr = pts.map((p) => [...p]);
  const deg = Math.min(k - 1, curr.length - 1);

  while (curr.length < maxpnt) {
    // Lane-Riesenfeld subdivision: double points, then average `deg` times
    const doubled: number[][] = [];
    for (let i = 0; i < curr.length; i++) {
      doubled.push([...curr[i]]);
      if (i < curr.length - 1) {
        doubled.push(curr[i].map((v, d) => 0.5 * (v + curr[i + 1][d])));
      }
    }
    let refined = doubled;
    for (let s = 1; s < deg; s++) {
      const next: number[][] = [];
      next.push([...refined[0]]);
      for (let i = 0; i < refined.length - 1; i++) {
        next.push(Array.from({ length: dim }, (_, d) => 0.5 * (refined[i][d] + refined[i + 1][d])));
      }
      next.push([...refined[refined.length - 1]]);
      refined = next;
    }
    curr = refined;
    if (curr.length >= 100_000) break;
  }

  if (is1D || c instanceof Float64Array) {
    return curr.map((p) => p[0]);
  }
  return curr;
}

/** Options for Mathcad-style {@link Binterp}. */
export interface BinterpOptions {
  /** Spline degree (default `3`, cubic). */
  degree?: number;
  /** Explicit interior knots (skips Durbin-Watson selection when provided). */
  knots?: SplineVectorInput;
  /** Target lower bound on Durbin-Watson statistic (default `1.5`, closer to `2` = uncorrelated residuals). */
  dwThreshold?: number;
  /** Maximum interior knots to test (default `Math.min(20, x.length - degree - 1)`). */
  maxKnots?: number;
}

/** Result returned by Mathcad-style {@link Binterp}. */
export interface BinterpResult {
  /** Fitted {@link BSpline} object. */
  readonly spline: BSpline;
  /** Selected knot vector. */
  readonly knots: number[];
  /** B-spline tuple `{ t, c, k }`. */
  readonly tck: BSplineTuple;
  /** Durbin-Watson statistic of the fitted residuals (near `2` for white-noise residuals). */
  readonly dw: number;
  /** Evaluate the fitted spline at scalar or array `x`. */
  evaluate(x: number): number;
  evaluate(x: SplineVectorInput): number[];
}

/**
 * Mathcad B-spline interpolation / Durbin-Watson knot-selected spline (`Binterp`).
 *
 * Selects the minimum number of interior knots for a least-squares B-spline of degree `k`
 * (default `3`) such that the Durbin-Watson statistic of the residuals reaches `dwThreshold`
 * (default `1.5`, targeting uncorrelated residuals near `DW = 2`), reusing `durbinWatson`
 * from `@danielsimonjr/mathts-statistics`.
 *
 * @param vx - Strictly increasing x-coordinates
 * @param vy - Corresponding y-values
 * @param options - Optional degree, explicit knots, `dwThreshold`, and `maxKnots`
 * @returns A {@link BinterpResult} containing the fitted `BSpline`, knots, `dw`, and `evaluate`.
 *   With a number `x` and a fit `b` (from `Binterp` or `Spline2`) as in Mathcad: the value and the
 *   first three derivatives at `x`
 */
export function Binterp(
  vx: SplineVectorInput,
  vy: SplineVectorInput,
  options?: BinterpOptions
): BinterpResult;
export function Binterp(x: number, b: BinterpResult): number[];
export function Binterp(
  vx: SplineVectorInput | number,
  vy: SplineVectorInput | BinterpResult,
  options: BinterpOptions = {}
): BinterpResult | number[] {
  if (typeof vx === 'number') {
    const spline = (vy as Partial<BinterpResult> | null)?.spline;
    if (!(spline instanceof BSpline)) {
      throw new TypeError('Binterp: b must be the result of Binterp or Spline2');
    }
    return [0, 1, 2, 3].map((nu) => spline.evaluate(vx, nu));
  }
  return fitBinterp(vx, vy as SplineVectorInput, options);
}

function fitBinterp(
  vx: SplineVectorInput,
  vy: SplineVectorInput,
  options: BinterpOptions
): BinterpResult {
  const xs = toNumericArray('Binterp', vx, 'vx');
  const ys = toNumericArray('Binterp', vy, 'vy');
  if (xs.length !== ys.length) {
    throw new RangeError('Binterp: vx and vy must have the same length');
  }
  const k = options.degree ?? 3;
  if (!Number.isInteger(k) || k < 1) {
    throw new RangeError('Binterp: degree must be a positive integer');
  }
  assertStrictIncreasing('Binterp', xs, k + 1, 'vx');
  assertFiniteArray('Binterp', ys, 'vy');

  const n = xs.length;
  const dwTarget = options.dwThreshold ?? 1.5;

  const fitWithKnots = (t: number[]): { spl: BSpline; dw: number; rss: number } => {
    const ws = new Array<number>(n).fill(1);
    const c = fitOnKnots(xs, ys, ws, t, k, 'Binterp');
    const spl = new BSpline(t, c, k, true);
    const residuals = xs.map((xv, i) => ys[i] - spl.evaluate(xv));
    let rss = 0;
    for (const r of residuals) rss += r * r;
    const dw = rss < 1e-24 ? 2.0 : durbinWatson(residuals);
    return { spl, dw, rss };
  };

  let chosen: { spl: BSpline; dw: number; rss: number };

  if (options.knots !== undefined) {
    const inner = toNumericArray('Binterp', options.knots, 'knots');
    const t = augknt([xs[0], ...inner, xs[n - 1]], k + 1);
    chosen = fitWithKnots(t);
  } else {
    const maxInterior = Math.min(options.maxKnots ?? 20, Math.max(0, n - k - 1));
    chosen = fitWithKnots(augknt([xs[0], xs[n - 1]], k + 1));

    if (chosen.dw < dwTarget && maxInterior > 0) {
      let bestDist = Math.abs(chosen.dw - 2);
      for (let m = 1; m <= maxInterior; m++) {
        const inner: number[] = [];
        for (let j = 1; j <= m; j++) {
          const pos = (j * (n - 1)) / (m + 1);
          const lo = Math.floor(pos);
          const frac = pos - lo;
          inner.push(xs[lo] + frac * (xs[Math.min(n - 1, lo + 1)] - xs[lo]));
        }
        const t = augknt([xs[0], ...inner, xs[n - 1]], k + 1);
        const cand = fitWithKnots(t);
        const dist = Math.abs(cand.dw - 2);
        if (cand.dw >= dwTarget && cand.dw <= 4 - dwTarget) {
          chosen = cand;
          break;
        }
        if (dist < bestDist) {
          bestDist = dist;
          chosen = cand;
        }
      }
    }
  }

  const spl = chosen.spl;
  function evaluate(x: number): number;
  function evaluate(x: SplineVectorInput): number[];
  function evaluate(x: number | SplineVectorInput): number | number[] {
    return typeof x === 'number' ? spl.evaluate(x) : spl.evaluate(x);
  }

  return {
    spline: spl,
    knots: [...spl.t],
    tck: spl.tck,
    dw: chosen.dw,
    evaluate,
  };
}
