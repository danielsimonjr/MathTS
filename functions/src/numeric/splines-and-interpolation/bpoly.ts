/**
 * Bernstein basis polynomials (`BernsteinBasis`) and piecewise Bernstein-basis
 * polynomials (`BPoly`, matching SciPy `scipy.interpolate.BPoly`).
 *
 * @packageDocumentation
 */

import {
  assertFiniteArray,
  bracketSegment,
  toNumericArray,
  toNumericMatrix,
  type SplineVectorInput,
} from './helpers.js';
import { PPoly, type ExtrapolateMode } from './ppoly.js';

/** Compute binomial coefficient C(n, k) accurately in float64. */
function binomial(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  if (k === 0 || k === n) return 1;
  const r = Math.min(k, n - k);
  let res = 1;
  for (let i = 1; i <= r; i++) {
    res = (res * (n - r + i)) / i;
  }
  return res;
}

/** Evaluate a single Bernstein basis polynomial B_{i,n}(x) on [0, 1]. */
function evalBernsteinScalar(d: number, n: number, x: number): number {
  if (Number.isNaN(x)) return NaN;
  if (x < 0 || x > 1 || n < 0 || n > d) return 0;
  if (x === 0) return n === 0 ? 1 : 0;
  if (x === 1) return n === d ? 1 : 0;
  return binomial(d, n) * Math.pow(x, n) * Math.pow(1 - x, d - n);
}

/**
 * Evaluate the Bernstein basis polynomial `B_{n, d}(x) = C(d, n) * x^n * (1 - x)^(d - n)`
 * on `[0, 1]` (and `0` outside `[0, 1]`), matching Mathematica `BernsteinBasis[d, n, x]`.
 *
 * @param d - Non-negative integer degree
 * @param n - Basis index (`0 <= n <= d`, returns `0` outside range)
 * @param x - Evaluation point or array of points
 * @returns Basis value(s)
 *
 * @example
 * BernsteinBasis(3, 1, 0.5); // 0.375
 */
export function BernsteinBasis(d: number, n: number, x: number): number;
export function BernsteinBasis(d: number, n: number, x: SplineVectorInput): number[];
export function BernsteinBasis(
  d: number,
  n: number,
  x: number | SplineVectorInput
): number | number[] {
  if (typeof d !== 'number' || typeof n !== 'number') {
    throw new TypeError('BernsteinBasis: degree d and index n must be numbers');
  }
  if (!Number.isInteger(d) || d < 0) {
    throw new RangeError('BernsteinBasis: degree d must be a non-negative integer');
  }
  if (!Number.isInteger(n)) {
    throw new RangeError('BernsteinBasis: index n must be an integer');
  }
  if (typeof x === 'number') {
    return evalBernsteinScalar(d, n, x);
  }
  const pts = toNumericArray('BernsteinBasis', x, 'x');
  return pts.map((v) => evalBernsteinScalar(d, n, v));
}

/** Evaluate a single Bernstein polynomial at local parameter `t` via de Casteljau's algorithm. */
function evalBernsteinDeCasteljau(coeffs: readonly number[], t: number): number {
  const k = coeffs.length;
  if (k === 1) return coeffs[0];
  const work = new Float64Array(coeffs);
  const s = 1 - t;
  for (let r = 1; r < k; r++) {
    for (let i = 0; i < k - r; i++) {
      work[i] = s * work[i] + t * work[i + 1];
    }
  }
  return work[0];
}

/**
 * Piecewise polynomial in the Bernstein basis (SciPy `scipy.interpolate.BPoly` parity).
 *
 * On interval `[x[i], x[i + 1]]`, with `t = (q - x[i]) / (x[i + 1] - x[i])`:
 * `S(q) = sum_{j=0}^{k-1} c[j][i] * C(k-1, j) * t^j * (1 - t)^(k - 1 - j)`.
 *
 * @example
 * const bp = BPoly.fromDerivatives([0, 1], [[0, 1], [1, 0]]);
 * bp.evaluate(0.5);
 */
export class BPoly {
  /** Bernstein coefficients of shape `[k, m]` where `k = degree + 1`, `m = x.length - 1`. */
  public c: number[][];
  /** Strictly monotonic breakpoints of length `m + 1`. */
  public x: number[];
  /** Extrapolation mode (`true` default, `false`, or `'periodic'`). */
  public extrapolate: ExtrapolateMode;

  /**
   * Construct a piecewise polynomial in the Bernstein basis.
   *
   * @param c - Coefficient matrix of shape `[k, m]`
   * @param x - Strictly monotonic breakpoints of length `m + 1`
   * @param extrapolate - Extrapolation mode (default `true`)
   */
  public constructor(
    c: readonly (readonly number[])[],
    x: SplineVectorInput,
    extrapolate: ExtrapolateMode = true
  ) {
    const xArr = toNumericArray('BPoly', x, 'x');
    if (xArr.length < 2) {
      throw new RangeError('BPoly: x must have at least 2 breakpoints');
    }
    assertFiniteArray('BPoly', xArr, 'x');
    const asc = xArr[1] > xArr[0];
    if (xArr[1] === xArr[0]) {
      throw new RangeError('BPoly: x must be strictly monotonic');
    }
    for (let i = 2; i < xArr.length; i++) {
      if (asc ? !(xArr[i] > xArr[i - 1]) : !(xArr[i] < xArr[i - 1])) {
        throw new RangeError('BPoly: x must be strictly monotonic');
      }
    }
    const cMat = toNumericMatrix('BPoly', c, 'c');
    const m = xArr.length - 1;
    if (cMat.length === 0) {
      throw new RangeError('BPoly: c must have at least 1 row');
    }
    for (let r = 0; r < cMat.length; r++) {
      if (cMat[r].length !== m) {
        throw new RangeError(`BPoly: row ${r} of c has length ${cMat[r].length}, expected ${m}`);
      }
    }
    this.c = cMat;
    this.x = xArr;
    this.extrapolate = extrapolate;
  }

  /** Polynomial order (`degree + 1`). */
  public get order(): number {
    return this.c.length;
  }

  /** Number of pieces (`x.length - 1`). */
  public get pieces(): number {
    return this.x.length - 1;
  }

  /**
   * Evaluate this piecewise Bernstein polynomial (or its `nu`-th derivative).
   *
   * @param xq - Evaluation point or array of points
   * @param nu - Derivative order (default `0`)
   * @param extrapolate - Extrapolation override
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
      throw new RangeError('BPoly.evaluate: nu must be an integer');
    }
    if (nu !== 0) {
      const target = nu > 0 ? this.derivative(nu) : this.antiderivative(-nu);
      return typeof xq === 'number'
        ? target.evaluate(xq, 0, extrapolate)
        : target.evaluate(xq, 0, extrapolate);
    }
    if (typeof xq === 'number') return this.evalScalar(xq, extrapolate);
    const pts = toNumericArray('BPoly.evaluate', xq, 'x');
    return pts.map((v) => this.evalScalar(v, extrapolate));
  }

  /** Evaluate at a single point via de Casteljau's algorithm. */
  private evalScalar(q: number, extrap: ExtrapolateMode): number {
    if (Number.isNaN(q)) return NaN;
    const x = this.x;
    const m = x.length - 1;
    const lo = Math.min(x[0], x[m]);
    const hi = Math.max(x[0], x[m]);
    let qe = q;
    if (extrap === 'periodic') {
      if (!Number.isFinite(q)) return NaN;
      const period = hi - lo;
      let r = (q - lo) % period;
      if (r < 0) r += period;
      qe = lo + r;
    } else if (extrap === false && (q < lo || q > hi)) {
      return NaN;
    }
    const idx = bracketSegment(x, qe);
    if (idx < 0) return NaN;
    const h = x[idx + 1] - x[idx];
    const t = (qe - x[idx]) / h;
    const piece = new Array<number>(this.c.length);
    for (let r = 0; r < this.c.length; r++) piece[r] = this.c[r][idx];
    return evalBernsteinDeCasteljau(piece, t);
  }

  /**
   * Construct a `BPoly` representing the `nu`-th derivative.
   *
   * @param nu - Derivative order (default `1`)
   * @returns Derivative `BPoly`
   */
  public derivative(nu = 1): BPoly {
    if (!Number.isInteger(nu)) {
      throw new RangeError('BPoly.derivative: nu must be an integer');
    }
    if (nu === 0) {
      return new BPoly(
        this.c.map((r) => [...r]),
        [...this.x],
        this.extrapolate
      );
    }
    if (nu < 0) return this.antiderivative(-nu);

    let cCurr = this.c;
    const xCurr = [...this.x];
    const m = xCurr.length - 1;
    for (let step = 0; step < nu; step++) {
      const k = cCurr.length;
      if (k <= 1) {
        return new BPoly([new Array<number>(m).fill(0)], xCurr, this.extrapolate);
      }
      const deg = k - 1;
      const newC: number[][] = Array.from({ length: deg }, () => new Array<number>(m));
      for (let i = 0; i < m; i++) {
        const invH = deg / (xCurr[i + 1] - xCurr[i]);
        for (let r = 0; r < deg; r++) {
          newC[r][i] = (cCurr[r + 1][i] - cCurr[r][i]) * invH;
        }
      }
      cCurr = newC;
    }
    return new BPoly(cCurr, xCurr, this.extrapolate);
  }

  /**
   * Construct a `BPoly` representing the `nu`-th antiderivative (vanishing at `x[0]`).
   *
   * @param nu - Antiderivative order (default `1`)
   * @returns Antiderivative `BPoly`
   */
  public antiderivative(nu = 1): BPoly {
    if (!Number.isInteger(nu)) {
      throw new RangeError('BPoly.antiderivative: nu must be an integer');
    }
    if (nu === 0) {
      return new BPoly(
        this.c.map((r) => [...r]),
        [...this.x],
        this.extrapolate
      );
    }
    if (nu < 0) return this.derivative(-nu);

    let cCurr = this.c;
    const xCurr = [...this.x];
    let extrapCurr: ExtrapolateMode = this.extrapolate;
    const m = xCurr.length - 1;
    for (let step = 0; step < nu; step++) {
      const k = cCurr.length;
      const newC: number[][] = Array.from({ length: k + 1 }, () => new Array<number>(m));
      let accum = 0;
      for (let i = 0; i < m; i++) {
        const scale = (xCurr[i + 1] - xCurr[i]) / k;
        newC[0][i] = accum;
        for (let r = 1; r <= k; r++) {
          newC[r][i] = newC[r - 1][i] + cCurr[r - 1][i] * scale;
        }
        accum = newC[k][i];
      }
      extrapCurr = extrapCurr === 'periodic' ? true : extrapCurr;
      cCurr = newC;
    }
    return new BPoly(cCurr, xCurr, extrapCurr);
  }

  /**
   * Compute the definite integral over `[a, b]`.
   *
   * @param a - Lower limit
   * @param b - Upper limit
   * @param extrapolate - Optional extrapolation override
   * @returns Definite integral value
   */
  public integrate(a: number, b: number, extrapolate: ExtrapolateMode = this.extrapolate): number {
    if (typeof a !== 'number' || typeof b !== 'number') {
      throw new TypeError('BPoly.integrate: limits a and b must be numbers');
    }
    if (Number.isNaN(a) || Number.isNaN(b)) return NaN;
    if (a === b) return 0;
    const x = this.x;
    const m = x.length - 1;
    const lo = Math.min(x[0], x[m]);
    const hi = Math.max(x[0], x[m]);
    if (extrapolate === false && (a < lo || a > hi || b < lo || b > hi)) return NaN;
    const anti = this.antiderivative(1);
    if (extrapolate === 'periodic') {
      if (!Number.isFinite(a) || !Number.isFinite(b)) return NaN;
      const period = hi - lo;
      const fullIntegral = anti.evaluate(hi, 0, true) - anti.evaluate(lo, 0, true);
      const nA = Math.floor((a - lo) / period);
      const nB = Math.floor((b - lo) / period);
      return (
        (nB - nA) * fullIntegral +
        (anti.evaluate(b - nB * period, 0, true) - anti.evaluate(a - nA * period, 0, true))
      );
    }
    return anti.evaluate(b, 0, true) - anti.evaluate(a, 0, true);
  }

  /**
   * Convert this `BPoly` to an equivalent power-basis {@link PPoly}.
   *
   * @returns Equivalent `PPoly`
   */
  public toPowerBasis(): PPoly {
    const k = this.c.length;
    const deg = k - 1;
    const m = this.x.length - 1;
    const ppC: number[][] = Array.from({ length: k }, () => new Array<number>(m).fill(0));
    for (let i = 0; i < m; i++) {
      const h = this.x[i + 1] - this.x[i];
      // Expand sum_{j=0}^deg b_j * C(deg, j) * t^j * (1 - t)^(deg - j) in powers of t = dx/h
      const powerT = new Array<number>(k).fill(0);
      for (let j = 0; j <= deg; j++) {
        const scale = this.c[j][i] * binomial(deg, j);
        const rem = deg - j;
        for (let r = 0; r <= rem; r++) {
          const sign = (r & 1) === 0 ? 1 : -1;
          powerT[j + r] += scale * sign * binomial(rem, r);
        }
      }
      // powerT[p] is coeff of (dx/h)^p -> coeff of dx^p is powerT[p] / h^p
      for (let p = 0; p <= deg; p++) {
        ppC[deg - p][i] = powerT[p] / Math.pow(h, p);
      }
    }
    return new PPoly(ppC, [...this.x], this.extrapolate);
  }

  /**
   * Convert a power-basis {@link PPoly} into an equivalent Bernstein-basis `BPoly`.
   *
   * Matches SciPy `BPoly.from_power_basis(pp)`.
   *
   * @param pp - Power-basis piecewise polynomial
   * @param extrapolate - Optional extrapolation mode override
   * @returns Equivalent `BPoly`
   */
  public static fromPowerBasis(pp: PPoly, extrapolate?: ExtrapolateMode): BPoly {
    const k = pp.c.length;
    const deg = k - 1;
    const m = pp.x.length - 1;
    const bC: number[][] = Array.from({ length: k }, () => new Array<number>(m).fill(0));
    for (let i = 0; i < m; i++) {
      const h = pp.x[i + 1] - pp.x[i];
      // Local power coeffs in t = (x - x_i) / h: a_p = c[deg - p][i] * h^p
      const a = new Array<number>(k);
      for (let p = 0; p <= deg; p++) {
        a[p] = pp.c[deg - p][i] * Math.pow(h, p);
      }
      // Convert monomial t^p to Bernstein basis: b_j = sum_{p=0}^j a_p * C(j, p) / C(deg, p)
      for (let j = 0; j <= deg; j++) {
        let sum = 0;
        for (let p = 0; p <= j; p++) {
          sum += (a[p] * binomial(j, p)) / binomial(deg, p);
        }
        bC[j][i] = sum;
      }
    }
    return new BPoly(bC, [...pp.x], extrapolate ?? pp.extrapolate);
  }

  /**
   * Construct a piecewise polynomial in the Bernstein basis matching values and
   * derivatives at each breakpoint (SciPy `BPoly.from_derivatives`).
   *
   * @param xi - Strictly increasing breakpoints
   * @param yi - Array of derivative lists `yi[i] = [f(xi[i]), f'(xi[i]), ...]`
   * @param orders - Optional maximum derivative count(s) per interval
   * @param extrapolate - Extrapolation mode (default `true`)
   * @returns Piecewise Hermite `BPoly`
   */
  public static fromDerivatives(
    xi: SplineVectorInput,
    yi: readonly (readonly number[])[],
    orders?: number | readonly number[],
    extrapolate: ExtrapolateMode = true
  ): BPoly {
    const xs = toNumericArray('BPoly.fromDerivatives', xi, 'xi');
    if (xs.length < 2) {
      throw new RangeError('BPoly.fromDerivatives: xi must have at least 2 points');
    }
    assertFiniteArray('BPoly.fromDerivatives', xs, 'xi');
    if (yi.length !== xs.length) {
      throw new RangeError('BPoly.fromDerivatives: xi and yi must have the same length');
    }

    const m = xs.length - 1;
    const pieceBernstein: number[][] = [];
    let maxK = 1;

    for (let i = 0; i < m; i++) {
      const h = xs[i + 1] - xs[i];
      if (!(h > 0)) {
        throw new RangeError('BPoly.fromDerivatives: xi must be strictly increasing');
      }
      const leftDerivs = yi[i];
      const rightDerivs = yi[i + 1];
      let nl = leftDerivs.length;
      let nr = rightDerivs.length;
      if (orders !== undefined) {
        const maxDeg = typeof orders === 'number' ? orders : orders[i];
        const cap = maxDeg + 1;
        while (nl + nr > cap) {
          if (nl >= nr) nl--;
          else nr--;
        }
      }
      const k = nl + nr;
      const deg = k - 1;
      if (k > maxK) maxK = k;

      const b = new Array<number>(k).fill(0);
      // Forward from left endpoint: b[0..nl-1]
      // f^(r)(a) = (deg! / (deg-r)!) * h^(-r) * Delta^r b[0]
      for (let r = 0; r < nl; r++) {
        // Falling factorial deg * (deg-1) * ... * (deg-r+1)
        let fall = 1;
        for (let j = 0; j < r; j++) fall *= deg - j;
        const deltaR = (leftDerivs[r] * Math.pow(h, r)) / fall;
        // deltaR = sum_{j=0}^r (-1)^(r-j) C(r, j) b[j] => b[r] = deltaR - sum_{j=0}^{r-1} (-1)^(r-j) C(r, j) b[j]
        let sumPrev = 0;
        for (let j = 0; j < r; j++) {
          const sign = ((r - j) & 1) === 0 ? 1 : -1;
          sumPrev += sign * binomial(r, j) * b[j];
        }
        b[r] = deltaR - sumPrev;
      }

      // Backward from right endpoint: b[deg .. deg-nr+1]
      // f^(r)(b) = (deg! / (deg-r)!) * h^(-r) * sum_{j=0}^r (-1)^j C(r, j) b[deg - j]
      for (let r = 0; r < nr; r++) {
        let fall = 1;
        for (let j = 0; j < r; j++) fall *= deg - j;
        const deltaR = (rightDerivs[r] * Math.pow(h, r)) / fall;
        // deltaR = sum_{j=0}^r (-1)^j C(r, j) b[deg - j]
        let sumPrev = 0;
        for (let j = 0; j < r; j++) {
          const sign = (j & 1) === 0 ? 1 : -1;
          sumPrev += sign * binomial(r, j) * b[deg - j];
        }
        const signR = (r & 1) === 0 ? 1 : -1;
        b[deg - r] = signR * (deltaR - sumPrev);
      }

      pieceBernstein.push(b);
    }

    // Degree-elevate every piece to uniform order maxK
    const cMat: number[][] = Array.from({ length: maxK }, () => new Array<number>(m));
    for (let i = 0; i < m; i++) {
      let b = pieceBernstein[i];
      while (b.length < maxK) {
        const d = b.length;
        const next = new Array<number>(d + 1);
        next[0] = b[0];
        next[d] = b[d - 1];
        for (let j = 1; j < d; j++) {
          next[j] = (j / d) * b[j - 1] + (1 - j / d) * b[j];
        }
        b = next;
      }
      for (let r = 0; r < maxK; r++) {
        cMat[r][i] = b[r];
      }
    }
    return new BPoly(cMat, xs, extrapolate);
  }
}
