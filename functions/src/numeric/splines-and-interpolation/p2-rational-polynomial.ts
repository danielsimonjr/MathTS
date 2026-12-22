/**
 * Rational and Hermite/Newton polynomial interpolators for `#1642` (`FN-NUM-6-p2`).
 *
 * Implements:
 * - {@link FloaterHormannInterpolator} (`scipy.interpolate.FloaterHormannInterpolator`)
 * - {@link KroghInterpolator} (`scipy.interpolate.KroghInterpolator`)
 * - {@link krogh_interpolate} (`scipy.interpolate.krogh_interpolate`)
 * - {@link rationalint} (Mathcad Bulirsch-Stoer diagonal rational interpolation)
 * - {@link Thielecoeff} (Mathcad Thiele reciprocal-difference coefficients)
 * - {@link Thiele} (Mathcad Thiele continued-fraction rational interpolation)
 *
 * @packageDocumentation
 */

import {
  p2AssertFinite,
  p2AssertIntRange,
  p2RealMatrixEigenvalues,
  p2ToVector,
  type P2ComplexValue,
  type P2VectorInput,
} from './p2-core.js';

/** Options for {@link FloaterHormannInterpolator}. */
export interface FloaterHormannOptions {
  /** Blending degree `0 <= d <= points.length - 1` (default `3`, clamped if `n <= 3` only when omitted). */
  d?: number;
}

/** Options for {@link Thiele}. */
export interface ThieleOptions {
  /** If `true`, treat the second argument as precomputed {@link Thielecoeff} coefficients instead of `vy`. */
  fromCoeffs?: boolean;
}

// =============================================================================
// Complex arithmetic helpers (allocation-light, no casts)
// =============================================================================

function cAdd(a: P2ComplexValue, b: P2ComplexValue): P2ComplexValue {
  return { re: a.re + b.re, im: a.im + b.im };
}

function cDiv(a: P2ComplexValue, b: P2ComplexValue): P2ComplexValue {
  const denom = b.re * b.re + b.im * b.im;
  if (denom === 0) return { re: NaN, im: NaN };
  return {
    re: (a.re * b.re + a.im * b.im) / denom,
    im: (a.im * b.re - a.re * b.im) / denom,
  };
}

function cAbs(z: P2ComplexValue): number {
  return Math.hypot(z.re, z.im);
}

/**
 * Compute finite eigenvalues of the barycentric arrowhead pencil
 * `(A, B)` with `A = [[0, weights], [1, diag(pts)]]` and `B = diag(0, 1, ..., 1)`
 * via shift-invert `K = diag(1/d) - (1/(S*d)) * (weights/d)^T`.
 *
 * When `expectedFiniteCount` is provided (e.g. `n - 1 - d` for Floater-Hormann poles
 * whose denominator has a known Jordan block at infinity), returns the exact
 * `expectedFiniteCount` eigenvalues corresponding to largest `|mu|`.
 */
function arrowheadFiniteEigenvalues(
  pts: readonly number[],
  weights: readonly number[],
  expectedFiniteCount?: number
): P2ComplexValue[] {
  const n = pts.length;
  if (n <= 1) return [];
  if (expectedFiniteCount !== undefined && expectedFiniteCount <= 0) return [];

  let minX = pts[0];
  let maxX = pts[0];
  for (let i = 1; i < n; i++) {
    if (pts[i] < minX) minX = pts[i];
    if (pts[i] > maxX) maxX = pts[i];
  }
  const span = Math.max(maxX - minX, 1);

  // Choose a real shift sigma well away from all nodes and with non-vanishing S = sum w_j / (x_j - sigma)
  let sigma = maxX + 1.3729 * span + 1.0;
  let d = pts.map((xj) => xj - sigma);
  let S = 0;
  let absS = 0;
  for (let i = 0; i < n; i++) {
    const term = weights[i] / d[i];
    S += term;
    absS += Math.abs(term);
  }
  if (absS === 0) return [];
  for (let attempt = 0; attempt < 5 && Math.abs(S) < 1e-10 * absS; attempt++) {
    sigma += (0.731 + 0.419 * attempt) * span;
    d = pts.map((xj) => xj - sigma);
    S = 0;
    absS = 0;
    for (let i = 0; i < n; i++) {
      const term = weights[i] / d[i];
      S += term;
      absS += Math.abs(term);
    }
  }
  if (Math.abs(S) === 0) return [];

  const K: number[][] = Array.from({ length: n }, (_, i) => {
    const row = new Array<number>(n);
    const invDi = 1 / d[i];
    for (let j = 0; j < n; j++) {
      row[j] = (i === j ? invDi : 0) - (invDi * weights[j]) / (S * d[j]);
    }
    return row;
  });

  const mus = p2RealMatrixEigenvalues(K);
  let maxMu = 0;
  for (const m of mus) {
    const am = cAbs(m);
    if (am > maxMu) maxMu = am;
  }
  if (maxMu === 0) return [];

  let kept: P2ComplexValue[];
  if (expectedFiniteCount !== undefined && expectedFiniteCount < mus.length) {
    const sorted = [...mus].sort((a, b) => cAbs(b) - cAbs(a));
    kept = sorted.slice(0, expectedFiniteCount).filter((m) => cAbs(m) > 1e-12 * maxMu);
  } else {
    kept = mus.filter((m) => cAbs(m) > 1e-11 * maxMu);
  }

  return kept.map((m) => {
    const inv = cDiv({ re: 1, im: 0 }, m);
    const re = sigma + inv.re;
    const im = Math.abs(inv.im) <= 1e-13 * Math.max(1, Math.abs(re)) ? 0 : inv.im;
    return { re, im };
  });
}

// =============================================================================
// Row 1: FloaterHormannInterpolator
// =============================================================================

/**
 * Floater-Hormann rational barycentric interpolator without real poles
 * (`scipy.interpolate.FloaterHormannInterpolator`).
 *
 * Blends local polynomial interpolants of degree `d` (`0 <= d <= n - 1`, default `3`)
 * using the exact Floater-Hormann (2007) barycentric weights:
 *
 * `w_k = sum_{i = max(0, k - d)}^{min(n - 1 - d, k)} (-1)^i * prod_{j = i, j != k}^{i + d} 1 / (x_k - x_j)`
 *
 * The resulting rational function has no real poles, achieves `O(h^{d+1})` convergence
 * on smooth functions, and reproduces polynomials up to degree `d` exactly.
 */
export class FloaterHormannInterpolator {
  /** Sorted distinct interpolation abscissae. */
  public readonly points: number[];
  /** Corresponding ordinate values (reordered with `points`). */
  public readonly values: number[];
  /** Floater-Hormann barycentric weights. */
  public readonly weights: number[];
  /** Blending degree `d`. */
  public readonly d: number;

  /** Construct a Floater-Hormann rational interpolator on `(points, values)`. */
  public constructor(
    points: P2VectorInput,
    values: P2VectorInput,
    optionsOrD?: FloaterHormannOptions | number
  ) {
    const rawX = p2ToVector('FloaterHormannInterpolator', points, 'points');
    const rawY = p2ToVector('FloaterHormannInterpolator', values, 'values');
    if (rawX.length === 0) {
      throw new RangeError('FloaterHormannInterpolator: points must not be empty');
    }
    if (rawX.length !== rawY.length) {
      throw new RangeError(
        `FloaterHormannInterpolator: points and values must have the same length (${rawX.length} vs ${rawY.length})`
      );
    }
    p2AssertFinite('FloaterHormannInterpolator', rawX, 'points');
    p2AssertFinite('FloaterHormannInterpolator', rawY, 'values');

    const n = rawX.length;
    const dRaw =
      typeof optionsOrD === 'number' ? optionsOrD : (optionsOrD?.d ?? Math.min(3, n - 1));
    const d = p2AssertIntRange('FloaterHormannInterpolator', dRaw, 0, n - 1, 'd');

    // Sort nodes strictly ascending (Floater-Hormann guarantees no real poles for sorted nodes)
    const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => rawX[a] - rawX[b]);
    const xs = order.map((i) => rawX[i]);
    const ys = order.map((i) => rawY[i]);
    for (let i = 1; i < n; i++) {
      if (!(xs[i] > xs[i - 1])) {
        throw new RangeError('FloaterHormannInterpolator: points must be distinct');
      }
    }

    // Exact Floater-Hormann barycentric weights (eq. 18 of Floater & Hormann, Numer. Math. 2007)
    const weights = new Array<number>(n);
    for (let k = 0; k < n; k++) {
      const iMin = Math.max(0, k - d);
      const iMax = Math.min(n - 1 - d, k);
      let wk = 0;
      for (let i = iMin; i <= iMax; i++) {
        let prod = 1;
        for (let j = i; j <= i + d; j++) {
          if (j !== k) prod *= xs[k] - xs[j];
        }
        const term = 1 / prod;
        wk += i % 2 === 0 ? term : -term;
      }
      weights[k] = wk;
    }

    this.points = xs;
    this.values = ys;
    this.weights = weights;
    this.d = d;
  }

  /** Evaluate the Floater-Hormann rational interpolant at scalar or vector `x`. */
  public evaluate(x: number): number;
  public evaluate(x: P2VectorInput): number[];
  public evaluate(x: number | P2VectorInput): number | number[] {
    if (typeof x === 'number') return this.evalOne(x);
    const qs = p2ToVector('FloaterHormannInterpolator.evaluate', x, 'x');
    return qs.map((q) => this.evalOne(q));
  }

  /** Evaluate the `nu`-th derivative (`nu >= 0`) at scalar or vector `x` via Schneider-Werner recursion. */
  public derivative(x: number, nu?: number): number;
  public derivative(x: P2VectorInput, nu?: number): number[];
  public derivative(x: number | P2VectorInput, nu = 1): number | number[] {
    const order = p2AssertIntRange('FloaterHormannInterpolator.derivative', nu, 0, 12, 'nu');
    if (order === 0) {
      return typeof x === 'number' ? this.evalOne(x) : this.evaluate(x);
    }
    if (typeof x === 'number') return this.evalDerivativesOne(x, order)[order];
    const qs = p2ToVector('FloaterHormannInterpolator.derivative', x, 'x');
    return qs.map((q) => this.evalDerivativesOne(q, order)[order]);
  }

  /** Return `[r(x), r'(x), ..., r^{(der - 1)}(x)]` at scalar `x`. */
  public derivatives(x: number, der?: number): number[] {
    const count = p2AssertIntRange(
      'FloaterHormannInterpolator.derivatives',
      der ?? 2,
      1,
      13,
      'der'
    );
    return this.evalDerivativesOne(x, count - 1);
  }

  /** Return the finite complex poles of the rational interpolant. */
  public poles(): P2ComplexValue[] {
    const rawDeg = this.points.length - 1 - this.d;
    // In Floater-Hormann, sum_{i=0}^{rawDeg} (-1)^i === 0 whenever rawDeg is odd,
    // so the leading power cancels identically and D(x) always has even degree.
    const expected = rawDeg - (rawDeg % 2);
    return arrowheadFiniteEigenvalues(this.points, this.weights, expected);
  }

  /** Return the residues of the rational interpolant at each finite pole returned by {@link poles}. */
  public residues(): P2ComplexValue[] {
    const poles = this.poles();
    return poles.map((p) => {
      let num: P2ComplexValue = { re: 0, im: 0 };
      let dDen: P2ComplexValue = { re: 0, im: 0 };
      for (let j = 0; j < this.points.length; j++) {
        const diff: P2ComplexValue = { re: p.re - this.points[j], im: p.im };
        const inv = cDiv({ re: 1, im: 0 }, diff);
        const invSq = {
          re: inv.re * inv.re - inv.im * inv.im,
          im: 2 * inv.re * inv.im,
        };
        const wf = this.weights[j] * this.values[j];
        num = cAdd(num, { re: wf * inv.re, im: wf * inv.im });
        dDen = cAdd(dDen, { re: -this.weights[j] * invSq.re, im: -this.weights[j] * invSq.im });
      }
      return cDiv(num, dDen);
    });
  }

  /** Return all complex roots of the rational interpolant. */
  public roots(): P2ComplexValue[] {
    const wf = this.weights.map((wj, j) => wj * this.values[j]);
    return arrowheadFiniteEigenvalues(this.points, wf);
  }

  private evalOne(x: number): number {
    if (Number.isNaN(x)) return NaN;
    const n = this.points.length;
    for (let j = 0; j < n; j++) {
      if (x === this.points[j]) return this.values[j];
    }
    let num = 0;
    let den = 0;
    for (let j = 0; j < n; j++) {
      const q = this.weights[j] / (x - this.points[j]);
      num += q * this.values[j];
      den += q;
    }
    return num / den;
  }

  /**
   * Exact barycentric derivatives `[r(x), r'(x), ..., r^{(maxDer)}(x)]` via
   * Schneider & Werner (1986) divided-difference recursion (works both on and off nodes).
   */
  private evalDerivativesOne(x: number, maxDer: number): number[] {
    if (Number.isNaN(x)) return new Array<number>(maxDer + 1).fill(NaN);
    const n = this.points.length;
    const out = new Array<number>(maxDer + 1);
    let nodeIdx = -1;
    for (let j = 0; j < n; j++) {
      if (x === this.points[j]) {
        nodeIdx = j;
        break;
      }
    }

    // Values of r(x) and differences g_k[j] = (g_{k-1}[j] - r^{(k-1)}(x)/(k-1)!) / (x_j - x)
    if (nodeIdx >= 0) {
      out[0] = this.values[nodeIdx];
      let g = new Array<number>(n).fill(0);
      for (let j = 0; j < n; j++) {
        if (j !== nodeIdx) {
          g[j] = (this.values[j] - out[0]) / (this.points[j] - x);
        }
      }
      let fact = 1;
      for (let m = 1; m <= maxDer; m++) {
        fact *= m;
        let sum = 0;
        for (let j = 0; j < n; j++) {
          if (j !== nodeIdx) sum += this.weights[j] * g[j];
        }
        const coeff = -sum / this.weights[nodeIdx];
        out[m] = fact * coeff;
        if (m < maxDer) {
          const nextG = new Array<number>(n).fill(0);
          for (let j = 0; j < n; j++) {
            if (j !== nodeIdx) {
              nextG[j] = (g[j] - coeff) / (this.points[j] - x);
            }
          }
          g = nextG;
        }
      }
      return out;
    }

    // Off-node evaluation via exact Leibniz rule on N(x) = r(x) * D(x)
    // D^{(k)}(x) = (-1)^k * k! * sum w_j / (x - x_j)^{k+1}
    // N^{(k)}(x) = (-1)^k * k! * sum w_j f_j / (x - x_j)^{k+1}
    const N = new Array<number>(maxDer + 1).fill(0);
    const D = new Array<number>(maxDer + 1).fill(0);
    const invPow = this.points.map((xj) => 1 / (x - xj));
    const curPow = [...invPow];
    let signFact = 1;
    for (let k = 0; k <= maxDer; k++) {
      if (k > 0) {
        signFact *= -k;
        for (let j = 0; j < n; j++) curPow[j] *= invPow[j];
      }
      let nk = 0;
      let dk = 0;
      for (let j = 0; j < n; j++) {
        const t = this.weights[j] * curPow[j];
        dk += t;
        nk += t * this.values[j];
      }
      N[k] = signFact * nk;
      D[k] = signFact * dk;
    }
    // Binomial coefficients for Leibniz inversion: r^{(m)} = (N^{(m)} - sum_{j=1}^m C(m,j) D^{(j)} r^{(m-j)}) / D^{(0)}
    const binom: number[][] = Array.from({ length: maxDer + 1 }, () =>
      new Array<number>(maxDer + 1).fill(0)
    );
    for (let m = 0; m <= maxDer; m++) {
      binom[m][0] = 1;
      binom[m][m] = 1;
      for (let j = 1; j < m; j++) binom[m][j] = binom[m - 1][j - 1] + binom[m - 1][j];
    }
    for (let m = 0; m <= maxDer; m++) {
      let sum = N[m];
      for (let j = 1; j <= m; j++) {
        sum -= binom[m][j] * D[j] * out[m - j];
      }
      out[m] = sum / D[0];
    }
    return out;
  }
}

// =============================================================================
// Rows 5 & 6: KroghInterpolator & krogh_interpolate
// =============================================================================

/**
 * Interpolating polynomial passing through points `(xi, yi)` with optional
 * confluent (Hermite) derivative constraints at repeated abscissae
 * (`scipy.interpolate.KroghInterpolator`).
 *
 * When a node `xi[j]` is repeated `m` consecutive times, the corresponding `yi`
 * entries specify `[f(x), f'(x), ..., f^{(m-1)}(x)]`.
 */
export class KroghInterpolator {
  /** Interpolation abscissae (possibly with consecutive repeats for Hermite derivatives). */
  public readonly xi: number[];
  /** Newton divided-difference coefficients `c[0..n-1]`. */
  public readonly c: number[];

  /** Construct a Krogh / Hermite polynomial interpolator from `(xi, yi)`. */
  public constructor(xi: P2VectorInput, yi: P2VectorInput) {
    const xs = p2ToVector('KroghInterpolator', xi, 'xi');
    const ys = p2ToVector('KroghInterpolator', yi, 'yi');
    if (xs.length === 0) {
      throw new RangeError('KroghInterpolator: xi must not be empty');
    }
    if (xs.length !== ys.length) {
      throw new RangeError(
        `KroghInterpolator: xi and yi must have the same length (${xs.length} vs ${ys.length})`
      );
    }
    p2AssertFinite('KroghInterpolator', xs, 'xi');
    p2AssertFinite('KroghInterpolator', ys, 'yi');

    const n = xs.length;
    // Build confluent divided-difference table (exact Krogh/Hermite recursion)
    // Track multiplicity index `mult[i]` for consecutive equal nodes
    const c = new Array<number>(n);
    const col = new Array<number>(n);
    // Start with 0th column: value at each node (for repeated nodes, use the first value of the block)
    const firstIdx = new Array<number>(n);
    const derOrder = new Array<number>(n);
    for (let i = 0; i < n; i++) {
      if (i > 0 && xs[i] === xs[i - 1]) {
        firstIdx[i] = firstIdx[i - 1];
        derOrder[i] = derOrder[i - 1] + 1;
      } else {
        firstIdx[i] = i;
        derOrder[i] = 0;
      }
      col[i] = ys[firstIdx[i]];
    }

    // Also reject non-adjacent duplicate nodes (matching SciPy KroghInterpolator requirement)
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        if (xs[i] === xs[j] && firstIdx[i] !== firstIdx[j]) {
          throw new RangeError(
            'KroghInterpolator: repeated abscissae must appear consecutively to specify derivatives'
          );
        }
      }
    }

    c[0] = col[0];
    let fact = 1;
    for (let k = 1; k < n; k++) {
      fact *= k;
      // Update column bottom-up so `col[i]` holds divided difference f[x_{i-k}, ..., x_i]
      for (let i = n - 1; i >= k; i--) {
        if (xs[i] === xs[i - k]) {
          // Confluent node: f[x, ..., x] = f^{(k)}(x) / k!
          col[i] = ys[firstIdx[i] + k] / fact;
        } else {
          col[i] = (col[i] - col[i - 1]) / (xs[i] - xs[i - k]);
        }
      }
      c[k] = col[k];
    }

    this.xi = xs;
    this.c = c;
  }

  /** Evaluate the interpolating polynomial at scalar or vector `x`. */
  public evaluate(x: number): number;
  public evaluate(x: P2VectorInput): number[];
  public evaluate(x: number | P2VectorInput): number | number[] {
    if (typeof x === 'number') return this.evalDerivativesOne(x, 1)[0];
    const qs = p2ToVector('KroghInterpolator.evaluate', x, 'x');
    return qs.map((q) => this.evalDerivativesOne(q, 1)[0]);
  }

  /** Evaluate the `der`-th derivative (`der >= 0`) at scalar or vector `x`. */
  public derivative(x: number, der?: number): number;
  public derivative(x: P2VectorInput, der?: number): number[];
  public derivative(x: number | P2VectorInput, der = 1): number | number[] {
    const order = p2AssertIntRange('KroghInterpolator.derivative', der, 0, 100, 'der');
    if (typeof x === 'number') return this.evalDerivativesOne(x, order + 1)[order];
    const qs = p2ToVector('KroghInterpolator.derivative', x, 'x');
    return qs.map((q) => this.evalDerivativesOne(q, order + 1)[order]);
  }

  /**
   * Evaluate `[P(x), P'(x), ..., P^{(der - 1)}(x)]` at scalar `x` (or matrix `[der][x.length]`
   * for vector `x`, matching `scipy.interpolate.KroghInterpolator.derivatives`).
   */
  public derivatives(x: number, der?: number): number[];
  public derivatives(x: P2VectorInput, der?: number): number[][];
  public derivatives(x: number | P2VectorInput, der?: number): number[] | number[][] {
    const count = p2AssertIntRange(
      'KroghInterpolator.derivatives',
      der ?? this.xi.length,
      1,
      100,
      'der'
    );
    if (typeof x === 'number') return this.evalDerivativesOne(x, count);
    const qs = p2ToVector('KroghInterpolator.derivatives', x, 'x');
    const perPt = qs.map((q) => this.evalDerivativesOne(q, count));
    return Array.from({ length: count }, (_, d) => perPt.map((row) => row[d]));
  }

  /**
   * Exact Horner-Newton evaluation of `[P(x), P'(x), ..., P^{(count-1)}(x)]`.
   *
   * Maintains the truncated Taylor expansion around `x` while folding the Newton
   * basis factors `(x - xi[k])` from `k = n - 1` down to `0`.
   */
  private evalDerivativesOne(x: number, count: number): number[] {
    if (Number.isNaN(x)) return new Array<number>(count).fill(NaN);
    const n = this.c.length;
    const taylor = new Array<number>(count).fill(0);
    taylor[0] = this.c[n - 1];
    for (let k = n - 2; k >= 0; k--) {
      const dx = x - this.xi[k];
      for (let j = count - 1; j >= 1; j--) {
        taylor[j] = taylor[j] * dx + taylor[j - 1];
      }
      taylor[0] = taylor[0] * dx + this.c[k];
    }
    let fact = 1;
    for (let j = 2; j < count; j++) {
      fact *= j;
      taylor[j] *= fact;
    }
    return taylor;
  }
}

/**
 * Convenience function for Krogh / Hermite polynomial interpolation
 * (`scipy.interpolate.krogh_interpolate`).
 *
 * @param xi - Interpolation abscissae (repeated consecutive values specify derivatives)
 * @param yi - Corresponding function (and derivative) values
 * @param x - Evaluation point (scalar or vector)
 * @param der - Derivative order (default `0`), or array of derivative orders
 * @returns Interpolated value(s) or derivative(s)
 */
export function krogh_interpolate(
  xi: P2VectorInput,
  yi: P2VectorInput,
  x: number,
  der?: number
): number;
export function krogh_interpolate(
  xi: P2VectorInput,
  yi: P2VectorInput,
  x: P2VectorInput,
  der?: number
): number[];
export function krogh_interpolate(
  xi: P2VectorInput,
  yi: P2VectorInput,
  x: number,
  der: readonly number[]
): number[];
export function krogh_interpolate(
  xi: P2VectorInput,
  yi: P2VectorInput,
  x: P2VectorInput,
  der: readonly number[]
): number[][];
export function krogh_interpolate(
  xi: P2VectorInput,
  yi: P2VectorInput,
  x: number | P2VectorInput,
  der: number | readonly number[] = 0
): number | number[] | number[][] {
  const interp = new KroghInterpolator(xi, yi);
  if (Array.isArray(der)) {
    const orders = der.map((d, idx) =>
      p2AssertIntRange('krogh_interpolate', d, 0, 100, `der[${idx}]`)
    );
    const maxOrder = orders.reduce((acc, v) => Math.max(acc, v), 0);
    if (typeof x === 'number') {
      const all = interp.derivatives(x, maxOrder + 1);
      return orders.map((o) => all[o]);
    }
    const allMat = interp.derivatives(x, maxOrder + 1);
    return orders.map((o) => allMat[o]);
  }
  const order = p2AssertIntRange('krogh_interpolate', der, 0, 100, 'der');
  if (typeof x === 'number') return interp.derivative(x, order);
  return interp.derivative(x, order);
}

// =============================================================================
// Row 17: rationalint (Mathcad Bulirsch-Stoer diagonal rational interpolation)
// =============================================================================

/**
 * Bulirsch-Stoer diagonal rational function interpolation (Mathcad `rationalint`).
 *
 * Uses the Neville-type Bulirsch-Stoer recurrence to evaluate the unique diagonal
 * rational interpolant `P(x) / Q(x)` passing through `(vx[i], vy[i])` without
 * explicitly forming polynomial coefficients.
 *
 * @param vx - Distinct interpolation abscissae
 * @param vy - Corresponding ordinates
 * @param x - Evaluation point (scalar or vector)
 * @returns Interpolated value(s)
 */
export function rationalint(vx: P2VectorInput, vy: P2VectorInput, x: number): number;
export function rationalint(vx: P2VectorInput, vy: P2VectorInput, x: P2VectorInput): number[];
export function rationalint(
  vx: P2VectorInput,
  vy: P2VectorInput,
  x: number | P2VectorInput
): number | number[] {
  const xs = p2ToVector('rationalint', vx, 'vx');
  const ys = p2ToVector('rationalint', vy, 'vy');
  if (xs.length === 0) {
    throw new RangeError('rationalint: vx must not be empty');
  }
  if (xs.length !== ys.length) {
    throw new RangeError(
      `rationalint: vx and vy must have the same length (${xs.length} vs ${ys.length})`
    );
  }
  p2AssertFinite('rationalint', xs, 'vx');
  p2AssertFinite('rationalint', ys, 'vy');
  const n = xs.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (xs[i] === xs[j]) {
        throw new RangeError('rationalint: vx entries must be distinct');
      }
    }
  }

  const evalOne = (xv: number): number => {
    if (Number.isNaN(xv)) return NaN;
    // Press et al. / Stoer & Bulirsch `ratint` with nearest-node ordering
    let ns = 0;
    let hh = Math.abs(xv - xs[0]);
    const c = new Array<number>(n);
    const d = new Array<number>(n);
    for (let i = 0; i < n; i++) {
      const h = Math.abs(xv - xs[i]);
      if (h === 0) return ys[i];
      if (h < hh) {
        ns = i;
        hh = h;
      }
      c[i] = ys[i];
      // Tiny perturbation avoids exact 0/0 when all data values are identically zero
      d[i] = ys[i] + 1e-25;
    }

    let y = ys[ns];
    ns--;
    for (let m = 1; m < n; m++) {
      for (let i = 0; i < n - m; i++) {
        const w = c[i + 1] - d[i];
        const h = xs[i + m] - xv;
        const t = ((xs[i] - xv) * d[i]) / h;
        const dd = t - c[i + 1];
        if (dd === 0) {
          throw new RangeError(`rationalint: pole encountered at x=${xv}`);
        }
        const factor = w / dd;
        d[i] = c[i + 1] * factor;
        c[i] = t * factor;
      }
      const dy = 2 * (ns + 1) < n - m ? c[ns + 1] : d[ns--];
      y += dy;
    }
    return y;
  };

  if (typeof x === 'number') return evalOne(x);
  const qs = p2ToVector('rationalint', x, 'x');
  return qs.map(evalOne);
}

// =============================================================================
// Rows 32 & 33: Thielecoeff & Thiele (Mathcad continued-fraction rational interpolation)
// =============================================================================

/**
 * Compute Thiele's reciprocal-difference continued-fraction coefficients
 * `[a_0, a_1, ..., a_{n-1}]` from `(vx, vy)` (Mathcad `Thielecoeff`).
 *
 * The coefficients define the continued fraction:
 * `R(x) = a_0 + (x - x_0) / (a_1 + (x - x_1) / (a_2 + ... + (x - x_{n-2}) / a_{n-1}))`.
 *
 * When the data already lie on a lower-order rational function (exact zero denominator
 * at depth `k`), the trailing coefficient is `Infinity`, cleanly terminating the
 * continued fraction without loss of accuracy.
 *
 * @param vx - Distinct interpolation abscissae
 * @param vy - Corresponding ordinates
 * @returns Array of `vx.length` Thiele continued-fraction coefficients
 */
export function Thielecoeff(vx: P2VectorInput, vy: P2VectorInput): number[] {
  const xs = p2ToVector('Thielecoeff', vx, 'vx');
  const ys = p2ToVector('Thielecoeff', vy, 'vy');
  if (xs.length === 0) {
    throw new RangeError('Thielecoeff: vx must not be empty');
  }
  if (xs.length !== ys.length) {
    throw new RangeError(
      `Thielecoeff: vx and vy must have the same length (${xs.length} vs ${ys.length})`
    );
  }
  p2AssertFinite('Thielecoeff', xs, 'vx');
  p2AssertFinite('Thielecoeff', ys, 'vy');
  const n = xs.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (xs[i] === xs[j]) {
        throw new RangeError('Thielecoeff: vx entries must be distinct');
      }
    }
  }
  if (n === 1) return [ys[0]];

  // Build reciprocal-difference table rho[k][i] = rho_k(x_i, ..., x_{i+k})
  const rho: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) rho[0][i] = ys[i];

  const coeffs = new Array<number>(n);
  coeffs[0] = rho[0][0];

  for (let i = 0; i < n - 1; i++) {
    const dy = rho[0][i] - rho[0][i + 1];
    rho[1][i] = dy === 0 ? Number.POSITIVE_INFINITY : (xs[i] - xs[i + 1]) / dy;
  }
  coeffs[1] = rho[1][0];

  for (let k = 2; k < n; k++) {
    for (let i = 0; i < n - k; i++) {
      const prevL = rho[k - 1][i];
      const prevR = rho[k - 1][i + 1];
      const finL = Number.isFinite(prevL);
      const finR = Number.isFinite(prevR);
      if (!finL && !finR) {
        rho[k][i] = Number.POSITIVE_INFINITY;
      } else if (!finL || !finR) {
        // One denominator term is infinite and the other is finite: (x_i - x_{i+k}) / (+-Inf) = 0
        rho[k][i] = rho[k - 2][i + 1];
      } else {
        const diff = prevL - prevR;
        rho[k][i] =
          Math.abs(diff) <= 1e-15 * Math.max(1, Math.abs(prevL), Math.abs(prevR))
            ? Number.POSITIVE_INFINITY
            : (xs[i] - xs[i + k]) / diff + rho[k - 2][i + 1];
      }
    }
    const r0 = rho[k][0];
    const rm2 = rho[k - 2][0];
    coeffs[k] = Number.isFinite(r0) && Number.isFinite(rm2) ? r0 - rm2 : Number.POSITIVE_INFINITY;
  }

  return coeffs;
}

/**
 * Evaluate Thiele's continued-fraction rational interpolant (Mathcad `Thiele`).
 *
 * - Default (`fromCoeffs: false`): computes `a = Thielecoeff(vx, vy)` and evaluates the
 *   continued fraction at scalar or vector `x`.
 * - With `{ fromCoeffs: true }`: treats the second argument directly as precomputed
 *   coefficients from {@link Thielecoeff}.
 *
 * @param vx - Interpolation abscissae
 * @param vyOrCoeffs - Ordinates `vy` (default) or precomputed Thiele coefficients
 * @param x - Evaluation point (scalar or vector)
 * @param options - Optional {@link ThieleOptions}
 * @returns Interpolated rational value(s)
 */
export function Thiele(
  vx: P2VectorInput,
  vyOrCoeffs: P2VectorInput,
  x: number,
  options?: ThieleOptions
): number;
export function Thiele(
  vx: P2VectorInput,
  vyOrCoeffs: P2VectorInput,
  x: P2VectorInput,
  options?: ThieleOptions
): number[];
export function Thiele(
  vx: P2VectorInput,
  vyOrCoeffs: P2VectorInput,
  x: number | P2VectorInput,
  options: ThieleOptions = {}
): number | number[] {
  const xs = p2ToVector('Thiele', vx, 'vx');
  const coeffs = options.fromCoeffs
    ? p2ToVector('Thiele', vyOrCoeffs, 'coeffs')
    : Thielecoeff(xs, vyOrCoeffs);
  if (xs.length === 0) {
    throw new RangeError('Thiele: vx must not be empty');
  }
  if (coeffs.length !== xs.length) {
    throw new RangeError(
      `Thiele: vx and coefficient vector must have the same length (${xs.length} vs ${coeffs.length})`
    );
  }
  p2AssertFinite('Thiele', xs, 'vx');

  // Effective length stops just before the first non-finite terminating coefficient (Infinity)
  let effLen = coeffs.length;
  for (let k = 0; k < coeffs.length; k++) {
    if (Number.isNaN(coeffs[k])) {
      throw new RangeError(`Thiele: coefficient[${k}] is NaN`);
    }
    if (!Number.isFinite(coeffs[k])) {
      effLen = k;
      break;
    }
  }

  const evalOne = (xv: number): number => {
    if (Number.isNaN(xv)) return NaN;
    if (effLen === 0) return coeffs[0];
    let val = coeffs[effLen - 1];
    for (let k = effLen - 2; k >= 0; k--) {
      val = coeffs[k] + (xv - xs[k]) / val;
    }
    return val;
  };

  if (typeof x === 'number') return evalOne(x);
  const qs = p2ToVector('Thiele', x, 'x');
  return qs.map(evalOne);
}
