/**
 * Rational and barycentric interpolation:
 * - {@link BarycentricInterpolator} & {@link barycentric_interpolate} (SciPy Berrut-Trefethen barycentric Lagrange)
 * - {@link AAA} (SciPy Nakatsukasa-Sète-Trefethen Adaptive Antoulas-Anderson rational approximation)
 * - {@link padecoef} (MATLAB Padé time-delay approximation of `exp(-T*s)`)
 *
 * @packageDocumentation
 */

import {
  assertFiniteArray,
  assertFiniteScalar,
  smallestRightSingularVector,
  toNumericArray,
  type SplineVectorInput,
} from './helpers.js';

/** Complex value `{ re, im }` used for rational poles, zeros, and residues in {@link AAA}. */
export interface ComplexRoot {
  /** Real part. */
  re: number;
  /** Imaginary part. */
  im: number;
}

/** Options for {@link BarycentricInterpolator} and {@link barycentric_interpolate}. */
export interface BarycentricOptions {
  /** Derivative order to evaluate in `barycentric_interpolate` (default `0`). */
  der?: number;
}

/** Options for {@link AAA}. */
export interface AAAOptions {
  /** Relative approximation tolerance (default `1e-13`). */
  rtol?: number;
  /** Maximum number of support points (SciPy snake_case; default `100`). */
  max_terms?: number;
  /** Maximum number of support points (camelCase alias; default `100`). */
  maxTerms?: number;
  /** Automatically clean up Froissart doublets (SciPy snake_case; default `true`). */
  clean_up?: boolean;
  /** Automatically clean up Froissart doublets (camelCase alias; default `true`). */
  cleanUp?: boolean;
  /** Residue magnitude tolerance for Froissart doublet removal (SciPy snake_case; default `1e-13`). */
  clean_up_tol?: number;
  /** Residue magnitude tolerance for Froissart doublet removal (camelCase alias; default `1e-13`). */
  cleanUpTol?: number;
}

/** Result of MATLAB {@link padecoef}. */
export interface PadeCoefResult {
  /** Numerator polynomial coefficients in descending powers of `s`. */
  num: number[];
  /** Denominator polynomial coefficients in descending powers of `s` (monic: `den[0] === 1`). */
  den: number[];
}

/**
 * Compute rescaled barycentric weights `w_j = 1 / prod_{k != j} ((x_j - x_k) / C)` using
 * logarithmic capacity `C = (max(x) - min(x)) / 4` (Berrut & Trefethen 2004 / SciPy).
 */
function computeBarycentricWeights(xi: readonly number[]): number[] {
  const n = xi.length;
  if (n === 0) return [];
  if (n === 1) return [1];

  let lo = xi[0];
  let hi = xi[0];
  for (let i = 1; i < n; i++) {
    if (xi[i] < lo) lo = xi[i];
    if (xi[i] > hi) hi = xi[i];
  }
  const capacity = (hi - lo) / 4 || 1;
  const invCap = 1 / capacity;

  const w = new Array<number>(n).fill(1);
  for (let j = 0; j < n; j++) {
    let prod = 1;
    const xj = xi[j];
    for (let k = 0; k < n; k++) {
      if (k === j) continue;
      const diff = xj - xi[k];
      if (diff === 0) {
        throw new RangeError('BarycentricInterpolator: interpolation nodes xi must be distinct');
      }
      prod *= diff * invCap;
    }
    w[j] = 1 / prod;
  }
  return w;
}

/**
 * Barycentric Lagrange polynomial interpolator
 * (SciPy `scipy.interpolate.BarycentricInterpolator` parity).
 *
 * Uses the numerically stable second barycentric form (Berrut & Trefethen 2004) with
 * capacity-rescaled weights, exact node evaluation (no `0/0`), incremental node addition
 * (`addXi`), dynamic y-replacement (`setYi`), and exact polynomial derivatives (`derivative`).
 *
 * @example
 * const interp = new BarycentricInterpolator([0, 1, 2, 3], [0, 1, 4, 9]);
 * interp.evaluate(1.5); // 2.25
 * interp.derivative(1.5, 1); // 3
 */
export class BarycentricInterpolator {
  /** Distinct interpolation nodes. */
  public xi: number[];
  /** Node values (may be `null` until supplied via `setYi`). */
  public yi: number[] | null;
  /** Capacity-rescaled barycentric weights. */
  public wi: number[];

  /**
   * Construct a `BarycentricInterpolator`.
   *
   * @param xi - Distinct 1-D interpolation nodes (non-empty)
   * @param yi - Optional function values matching `xi.length`
   */
  public constructor(xi: SplineVectorInput, yi?: SplineVectorInput) {
    const xArr = toNumericArray('BarycentricInterpolator', xi, 'xi');
    if (xArr.length === 0) {
      throw new RangeError('BarycentricInterpolator: xi must be non-empty');
    }
    assertFiniteArray('BarycentricInterpolator', xArr, 'xi');
    this.xi = xArr;
    this.wi = computeBarycentricWeights(xArr);
    if (yi !== undefined) {
      const yArr = toNumericArray('BarycentricInterpolator', yi, 'yi');
      if (yArr.length !== xArr.length) {
        throw new RangeError('BarycentricInterpolator: xi and yi must have the same length');
      }
      assertFiniteArray('BarycentricInterpolator', yArr, 'yi');
      this.yi = yArr;
    } else {
      this.yi = null;
    }
  }

  /**
   * Replace the interpolated y-values without recomputing barycentric weights (SciPy `set_yi`).
   *
   * @param yi - New node values of length `this.xi.length`
   */
  public setYi(yi: SplineVectorInput): void {
    const yArr = toNumericArray('BarycentricInterpolator.setYi', yi, 'yi');
    if (yArr.length !== this.xi.length) {
      throw new RangeError(
        `BarycentricInterpolator.setYi: expected ${this.xi.length} values, got ${yArr.length}`
      );
    }
    assertFiniteArray('BarycentricInterpolator.setYi', yArr, 'yi');
    this.yi = yArr;
  }

  /**
   * Append additional nodes `xiNew` (and optional `yiNew`) and update weights (SciPy `add_xi`).
   *
   * @param xiNew - New distinct nodes to add
   * @param yiNew - Optional corresponding y-values
   */
  public addXi(xiNew: SplineVectorInput, yiNew?: SplineVectorInput): void {
    const xAdd = toNumericArray('BarycentricInterpolator.addXi', xiNew, 'xi');
    assertFiniteArray('BarycentricInterpolator.addXi', xAdd, 'xi');
    if (yiNew !== undefined) {
      const yAdd = toNumericArray('BarycentricInterpolator.addXi', yiNew, 'yi');
      if (yAdd.length !== xAdd.length) {
        throw new RangeError('BarycentricInterpolator.addXi: xi and yi lengths must match');
      }
      assertFiniteArray('BarycentricInterpolator.addXi', yAdd, 'yi');
      this.yi = this.yi ? [...this.yi, ...yAdd] : yAdd;
    } else if (this.yi !== null && xAdd.length > 0) {
      throw new RangeError(
        'BarycentricInterpolator.addXi: yi must be supplied when yi is already set'
      );
    }
    this.xi = [...this.xi, ...xAdd];
    this.wi = computeBarycentricWeights(this.xi);
  }

  /** Evaluate the barycentric interpolant at a single scalar `x` with nodal values `vals`. */
  private evalScalarWithVals(x: number, vals: readonly number[]): number {
    if (Number.isNaN(x)) return NaN;
    const n = this.xi.length;
    if (n === 1) return vals[0];
    let num = 0;
    let den = 0;
    for (let j = 0; j < n; j++) {
      const diff = x - this.xi[j];
      if (diff === 0) return vals[j];
      const term = this.wi[j] / diff;
      num += term * vals[j];
      den += term;
    }
    return num / den;
  }

  /**
   * Evaluate the interpolating polynomial at scalar or array `x`.
   *
   * @param x - Evaluation point or vector of points
   * @returns Interpolated value(s)
   */
  public evaluate(x: number): number;
  public evaluate(x: SplineVectorInput): number[];
  public evaluate(x: number | SplineVectorInput): number | number[] {
    if (this.yi === null) {
      throw new Error('BarycentricInterpolator: yi values have not been set');
    }
    const vals = this.yi;
    if (typeof x === 'number') {
      return this.evalScalarWithVals(x, vals);
    }
    const pts = toNumericArray('BarycentricInterpolator.evaluate', x, 'x');
    return pts.map((q) => this.evalScalarWithVals(q, vals));
  }

  /**
   * Evaluate the `der`-th derivative of the interpolating polynomial at `x`
   * using the Berrut-Trefethen spectral differentiation matrix (SciPy `derivative`).
   *
   * @param x - Evaluation point or vector of points
   * @param der - Non-negative integer derivative order (default `1`)
   * @returns Derivative value(s)
   */
  public derivative(x: number, der?: number): number;
  public derivative(x: SplineVectorInput, der?: number): number[];
  public derivative(x: number | SplineVectorInput, der = 1): number | number[] {
    if (this.yi === null) {
      throw new Error('BarycentricInterpolator.derivative: yi values have not been set');
    }
    if (!Number.isInteger(der) || der < 0) {
      throw new RangeError(
        'BarycentricInterpolator.derivative: der must be a non-negative integer'
      );
    }
    if (der === 0) {
      return typeof x === 'number' ? this.evaluate(x) : this.evaluate(x);
    }
    const n = this.xi.length;
    if (der >= n) {
      if (typeof x === 'number') return Number.isNaN(x) ? NaN : 0;
      return toNumericArray('BarycentricInterpolator.derivative', x, 'x').map((q) =>
        Number.isNaN(q) ? NaN : 0
      );
    }

    // Apply the spectral differentiation matrix D `der` times to nodal values `yi`
    let curr = [...this.yi];
    for (let step = 0; step < der; step++) {
      const next = new Array<number>(n);
      for (let i = 0; i < n; i++) {
        let offDiag = 0;
        let diagSum = 0;
        const xi = this.xi[i];
        const invWi = 1 / this.wi[i];
        for (let j = 0; j < n; j++) {
          if (i === j) continue;
          const dij = (this.wi[j] * invWi) / (xi - this.xi[j]);
          offDiag += dij * curr[j];
          diagSum -= dij;
        }
        next[i] = offDiag + diagSum * curr[i];
      }
      curr = next;
    }

    if (typeof x === 'number') {
      return this.evalScalarWithVals(x, curr);
    }
    const pts = toNumericArray('BarycentricInterpolator.derivative', x, 'x');
    return pts.map((q) => this.evalScalarWithVals(q, curr));
  }
}

/**
 * Convenience function for barycentric Lagrange polynomial interpolation
 * (SciPy `scipy.interpolate.barycentric_interpolate` parity).
 *
 * @param xi - Distinct interpolation nodes
 * @param yi - Function values at `xi`
 * @param x - Evaluation point (scalar) or vector of points
 * @param options - Optional `{ der }` derivative order (default `0`)
 * @returns Interpolated scalar or array
 *
 * @example
 * barycentric_interpolate([0, 1, 2], [0, 1, 4], 1.5); // 2.25
 */
export function barycentric_interpolate(
  xi: SplineVectorInput,
  yi: SplineVectorInput,
  x: number,
  options?: BarycentricOptions
): number;
export function barycentric_interpolate(
  xi: SplineVectorInput,
  yi: SplineVectorInput,
  x: SplineVectorInput,
  options?: BarycentricOptions
): number[];
export function barycentric_interpolate(
  xi: SplineVectorInput,
  yi: SplineVectorInput,
  x: number | SplineVectorInput,
  options: BarycentricOptions = {}
): number | number[] {
  const interp = new BarycentricInterpolator(xi, yi);
  const der = options.der ?? 0;
  if (typeof x === 'number') {
    return der === 0 ? interp.evaluate(x) : interp.derivative(x, der);
  }
  return der === 0 ? interp.evaluate(x) : interp.derivative(x, der);
}

/** Complex arithmetic helpers for Aberth-Ehrlich complex polynomial root finding (used by AAA). */
function cAdd(a: ComplexRoot, b: ComplexRoot): ComplexRoot {
  return { re: a.re + b.re, im: a.im + b.im };
}
function cSub(a: ComplexRoot, b: ComplexRoot): ComplexRoot {
  return { re: a.re - b.re, im: a.im - b.im };
}
function cMul(a: ComplexRoot, b: ComplexRoot): ComplexRoot {
  return { re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re };
}
function cDiv(a: ComplexRoot, b: ComplexRoot): ComplexRoot {
  const denom = b.re * b.re + b.im * b.im;
  if (denom === 0) return { re: NaN, im: NaN };
  return {
    re: (a.re * b.re + a.im * b.im) / denom,
    im: (a.im * b.re - a.re * b.im) / denom,
  };
}
function cAbs(a: ComplexRoot): number {
  return Math.hypot(a.re, a.im);
}

/**
 * Find all complex roots of a real polynomial `coeffsDesc` (descending powers) using
 * the Aberth-Ehrlich iteration.
 *
 * @internal
 */
export function complexPolyRootsDesc(coeffsDesc: readonly number[]): ComplexRoot[] {
  // Trim leading near-zero coefficients
  let lead = 0;
  const maxAbs = coeffsDesc.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  if (maxAbs === 0) return [];
  while (lead < coeffsDesc.length - 1 && Math.abs(coeffsDesc[lead]) <= 1e-14 * maxAbs) {
    lead++;
  }
  const c = coeffsDesc.slice(lead).map((v) => v / coeffsDesc[lead]);
  const deg = c.length - 1;
  if (deg <= 0) return [];
  if (deg === 1) return [{ re: -c[1], im: 0 }];
  if (deg === 2) {
    const disc = c[1] * c[1] - 4 * c[2];
    if (disc >= 0) {
      const s = Math.sqrt(disc);
      return [
        { re: 0.5 * (-c[1] - s), im: 0 },
        { re: 0.5 * (-c[1] + s), im: 0 },
      ];
    }
    const s = Math.sqrt(-disc);
    return [
      { re: -0.5 * c[1], im: 0.5 * s },
      { re: -0.5 * c[1], im: -0.5 * s },
    ];
  }

  // Cauchy root bound radius
  let radius = 1;
  for (let i = 1; i <= deg; i++) {
    radius = Math.max(radius, 1 + Math.abs(c[i]));
  }
  const initR = Math.min(radius, 1 + Math.pow(Math.abs(c[deg]) || 1, 1 / deg));
  const roots: ComplexRoot[] = Array.from({ length: deg }, (_, k) => {
    const theta = (2 * Math.PI * k) / deg + 0.1234567;
    return { re: initR * Math.cos(theta), im: initR * Math.sin(theta) };
  });

  for (let iter = 0; iter < 200; iter++) {
    let maxStep = 0;
    for (let i = 0; i < deg; i++) {
      const z = roots[i];
      // Evaluate p(z) and p'(z) by Horner
      let p: ComplexRoot = { re: c[0], im: 0 };
      let dp: ComplexRoot = { re: 0, im: 0 };
      for (let k = 1; k <= deg; k++) {
        dp = cAdd(cMul(dp, z), p);
        p = cAdd(cMul(p, z), { re: c[k], im: 0 });
      }
      if (cAbs(p) <= 1e-15) continue;
      const newton = cDiv(p, dp);
      let sumInv: ComplexRoot = { re: 0, im: 0 };
      for (let j = 0; j < deg; j++) {
        if (j === i) continue;
        const diff = cSub(z, roots[j]);
        if (cAbs(diff) > 0) {
          sumInv = cAdd(sumInv, cDiv({ re: 1, im: 0 }, diff));
        }
      }
      const denom = cSub({ re: 1, im: 0 }, cMul(newton, sumInv));
      const delta = cDiv(newton, denom);
      if (Number.isFinite(delta.re) && Number.isFinite(delta.im)) {
        roots[i] = cSub(z, delta);
        maxStep = Math.max(maxStep, cAbs(delta));
      }
    }
    if (maxStep <= 1e-14) break;
  }

  // Clean tiny imaginary noise on real roots
  return roots.map((r) =>
    Math.abs(r.im) < 1e-11 * Math.max(1, Math.abs(r.re)) ? { re: r.re, im: 0 } : r
  );
}

/**
 * Expand `sum_{j=0}^{m-1} a_j * prod_{k != j} (u - u_k)` into descending polynomial coefficients
 * on shifted/scaled coordinates `u` for numerical stability.
 *
 * @internal
 */
export function barycentricPolyDesc(
  uNodes: readonly number[],
  coeffs: readonly number[]
): number[] {
  const m = uNodes.length;
  if (m === 0) return [0];
  // First build full nodal polynomial P(u) = prod_{k=0}^{m-1} (u - u_k) in descending powers
  let full = [1];
  for (let k = 0; k < m; k++) {
    const uk = uNodes[k];
    const next = new Array<number>(full.length + 1).fill(0);
    for (let i = 0; i < full.length; i++) {
      next[i] += full[i];
      next[i + 1] -= uk * full[i];
    }
    full = next;
  }

  // Divide full by (u - u_j) via synthetic division and accumulate a_j * (P(u) / (u - u_j))
  const total = new Array<number>(m).fill(0);
  for (let j = 0; j < m; j++) {
    const uj = uNodes[j];
    const aj = coeffs[j];
    if (aj === 0) continue;
    let rem = full[0];
    total[0] += aj * rem;
    for (let i = 1; i < m; i++) {
      rem = rem * uj + full[i];
      total[i] += aj * rem;
    }
  }
  return total;
}

/**
 * Adaptive Antoulas-Anderson (AAA) rational approximation in barycentric form
 * (SciPy `scipy.interpolate.AAA` parity; Nakatsukasa, Sète & Trefethen 2018).
 *
 * Greedily selects support points `z_j` minimizing the maximum error over the sample set `z`
 * and computes barycentric weights `w_j` from the smallest right singular vector of the
 * Loewner matrix. Supports exact evaluation, complex poles/residues/zeros extraction, and
 * Froissart doublet cleanup (`cleanUp`).
 *
 * @example
 * const z = Array.from({ length: 50 }, (_, i) => -1 + (2 * i) / 49);
 * const r = new AAA(z, z.map(Math.exp));
 * r.evaluate(0.3); // ~Math.exp(0.3) to ~1e-13
 */
export class AAA {
  /** Selected support points `z_j`. */
  public supportPoints: number[];
  /** Function values `f(z_j)` at the support points. */
  public supportValues: number[];
  /** Barycentric weights `w_j`. */
  public weights: number[];
  /** Maximum approximation error at each greedy iteration. */
  public readonly errors: number[];

  private readonly sampleZ: number[];
  private readonly sampleF: number[];
  private readonly cleanUpTolDefault: number;

  /**
   * Construct an `AAA` rational approximant to `(z, values)`.
   *
   * @param z - Distinct real sample points (length `>= 2`)
   * @param values - Function values at `z` (same length as `z`)
   * @param options - Optional `{ rtol, maxTerms / max_terms, cleanUp / clean_up, cleanUpTol / clean_up_tol }`
   */
  public constructor(z: SplineVectorInput, values: SplineVectorInput, options: AAAOptions = {}) {
    const zArr = toNumericArray('AAA', z, 'z');
    const fArr = toNumericArray('AAA', values, 'values');
    if (zArr.length < 2 || zArr.length !== fArr.length) {
      throw new RangeError('AAA: z and values must have equal length >= 2');
    }
    assertFiniteArray('AAA', zArr, 'z');
    assertFiniteArray('AAA', fArr, 'values');

    const rtol = options.rtol ?? 1e-13;
    const maxTerms = options.maxTerms ?? options.max_terms ?? 100;
    const doCleanUp = options.cleanUp ?? options.clean_up ?? true;
    const cleanUpTol = options.cleanUpTol ?? options.clean_up_tol ?? 1e-13;

    if (!Number.isFinite(rtol) || rtol < 0) {
      throw new RangeError('AAA: rtol must be a non-negative finite number');
    }
    if (!Number.isInteger(maxTerms) || maxTerms < 1) {
      throw new RangeError('AAA: maxTerms must be a positive integer');
    }

    this.sampleZ = [...zArr];
    this.sampleF = [...fArr];
    this.cleanUpTolDefault = cleanUpTol;
    this.supportPoints = [];
    this.supportValues = [];
    this.weights = [];
    this.errors = [];

    const M = zArr.length;
    let maxF = 0;
    let sumF = 0;
    for (let i = 0; i < M; i++) {
      maxF = Math.max(maxF, Math.abs(fArr[i]));
      sumF += fArr[i];
    }
    const meanF = sumF / M;
    const tol = rtol * (maxF || 1);

    // Check constant function early exit
    let initErr = 0;
    for (let i = 0; i < M; i++) {
      initErr = Math.max(initErr, Math.abs(fArr[i] - meanF));
    }
    if (initErr <= tol) {
      this.supportPoints = [zArr[0]];
      this.supportValues = [meanF];
      this.weights = [1];
      this.errors.push(initErr);
      return;
    }

    const remaining = new Array<boolean>(M).fill(true);
    const R = new Array<number>(M).fill(meanF);
    const maxIter = Math.min(maxTerms, Math.floor(M / 2));

    for (let step = 0; step < maxIter; step++) {
      // Pick remaining sample index maximizing |f - R|
      let bestIdx = -1;
      let bestErr = -1;
      for (let i = 0; i < M; i++) {
        if (!remaining[i]) continue;
        const err = Math.abs(fArr[i] - R[i]);
        if (err > bestErr) {
          bestErr = err;
          bestIdx = i;
        }
      }
      if (bestIdx < 0) break;

      remaining[bestIdx] = false;
      this.supportPoints.push(zArr[bestIdx]);
      this.supportValues.push(fArr[bestIdx]);

      const m = this.supportPoints.length;
      const J: number[] = [];
      for (let i = 0; i < M; i++) {
        if (remaining[i]) J.push(i);
      }
      if (J.length === 0) {
        this.weights = new Array<number>(m).fill(1 / Math.sqrt(m));
        this.errors.push(0);
        break;
      }

      // Build Cauchy matrix C and Loewner matrix A (|J| x m)
      const C: number[][] = Array.from({ length: J.length }, () => new Array<number>(m));
      const A: number[][] = Array.from({ length: J.length }, () => new Array<number>(m));
      for (let r = 0; r < J.length; r++) {
        const idx = J[r];
        const zr = zArr[idx];
        const fr = fArr[idx];
        for (let c = 0; c < m; c++) {
          const diff = zr - this.supportPoints[c];
          if (diff === 0) {
            throw new RangeError('AAA: sample points z must be distinct');
          }
          const inv = 1 / diff;
          C[r][c] = inv;
          A[r][c] = (fr - this.supportValues[c]) * inv;
        }
      }

      const { vector: w } = smallestRightSingularVector(A);
      this.weights = w;

      // Update rational approximation R on remaining indices J
      let maxErr = 0;
      for (let r = 0; r < J.length; r++) {
        const idx = J[r];
        let num = 0;
        let den = 0;
        for (let c = 0; c < m; c++) {
          const term = w[c] * C[r][c];
          num += term * this.supportValues[c];
          den += term;
        }
        const val = den === 0 ? fArr[idx] : num / den;
        R[idx] = val;
        const err = Math.abs(fArr[idx] - val);
        if (err > maxErr) maxErr = err;
      }
      this.errors.push(maxErr);
      if (maxErr <= tol) break;
    }

    if (doCleanUp && this.supportPoints.length > 2) {
      this.cleanUp(cleanUpTol);
    }
  }

  /**
   * Evaluate the barycentric rational approximant at scalar or vector `z`.
   *
   * @param z - Evaluation point(s)
   * @returns Evaluated scalar or array
   */
  public evaluate(z: number): number;
  public evaluate(z: SplineVectorInput): number[];
  public evaluate(z: number | SplineVectorInput): number | number[] {
    const evalOne = (q: number): number => {
      if (Number.isNaN(q)) return NaN;
      const m = this.supportPoints.length;
      if (m === 1) return this.supportValues[0];
      let num = 0;
      let den = 0;
      for (let j = 0; j < m; j++) {
        const diff = q - this.supportPoints[j];
        if (diff === 0) return this.supportValues[j];
        const term = this.weights[j] / diff;
        num += term * this.supportValues[j];
        den += term;
      }
      return num / den;
    };

    if (typeof z === 'number') return evalOne(z);
    const pts = toNumericArray('AAA.evaluate', z, 'z');
    return pts.map(evalOne);
  }

  /**
   * Compute all poles (real and complex conjugate pairs) of the rational approximant.
   *
   * @returns Array of complex poles `{ re, im }`
   */
  public poles(): ComplexRoot[] {
    const m = this.supportPoints.length;
    if (m <= 1) return [];
    const mid = 0.5 * (Math.min(...this.supportPoints) + Math.max(...this.supportPoints));
    const scale = 0.5 * (Math.max(...this.supportPoints) - Math.min(...this.supportPoints)) || 1;
    const uNodes = this.supportPoints.map((s) => (s - mid) / scale);
    const polyU = barycentricPolyDesc(uNodes, this.weights);
    const rootsU = complexPolyRootsDesc(polyU);
    return rootsU.map((r) => ({ re: mid + scale * r.re, im: scale * r.im }));
  }

  /**
   * Compute the residues `N(p) / D'(p)` corresponding to each pole returned by {@link poles}.
   *
   * @returns Array of complex residues `{ re, im }`
   */
  public residues(): ComplexRoot[] {
    const ps = this.poles();
    const m = this.supportPoints.length;
    return ps.map((p) => {
      let num: ComplexRoot = { re: 0, im: 0 };
      let dDen: ComplexRoot = { re: 0, im: 0 };
      for (let j = 0; j < m; j++) {
        const diff: ComplexRoot = { re: p.re - this.supportPoints[j], im: p.im };
        const inv = cDiv({ re: 1, im: 0 }, diff);
        const inv2 = cMul(inv, inv);
        const wj = this.weights[j];
        const fj = this.supportValues[j];
        num = cAdd(num, { re: wj * fj * inv.re, im: wj * fj * inv.im });
        dDen = cSub(dDen, { re: wj * inv2.re, im: wj * inv2.im });
      }
      return cDiv(num, dDen);
    });
  }

  /**
   * Compute all zeros of the rational approximant.
   *
   * @returns Array of complex zeros `{ re, im }`
   */
  public zeros(): ComplexRoot[] {
    const m = this.supportPoints.length;
    if (m <= 1) return [];
    const mid = 0.5 * (Math.min(...this.supportPoints) + Math.max(...this.supportPoints));
    const scale = 0.5 * (Math.max(...this.supportPoints) - Math.min(...this.supportPoints)) || 1;
    const uNodes = this.supportPoints.map((s) => (s - mid) / scale);
    const wf = this.weights.map((w, j) => w * this.supportValues[j]);
    const polyU = barycentricPolyDesc(uNodes, wf);
    const rootsU = complexPolyRootsDesc(polyU);
    return rootsU.map((r) => ({ re: mid + scale * r.re, im: scale * r.im }));
  }

  /**
   * Remove spurious Froissart doublets (poles with residue magnitude `< tol`) and refit
   * barycentric weights on the remaining support points (SciPy `AAA.clean_up`).
   *
   * @param tol - Residue magnitude threshold (default `cleanUpTol`)
   * @returns Number of Froissart doublets removed
   */
  public cleanUp(tol = this.cleanUpTolDefault): number {
    let removedTotal = 0;
    for (let pass = 0; pass < 5; pass++) {
      if (this.supportPoints.length <= 2) break;
      const ps = this.poles();
      const rs = this.residues();
      const toDrop = new Set<number>();
      for (let i = 0; i < ps.length; i++) {
        if (cAbs(rs[i]) < tol) {
          // Drop the support point nearest to this spurious pole
          let nearJ = 0;
          let nearD = Infinity;
          for (let j = 0; j < this.supportPoints.length; j++) {
            const d = Math.hypot(ps[i].re - this.supportPoints[j], ps[i].im);
            if (d < nearD) {
              nearD = d;
              nearJ = j;
            }
          }
          toDrop.add(nearJ);
        }
      }
      if (toDrop.size === 0 || this.supportPoints.length - toDrop.size < 1) break;

      const nextPts: number[] = [];
      const nextVals: number[] = [];
      for (let j = 0; j < this.supportPoints.length; j++) {
        if (!toDrop.has(j)) {
          nextPts.push(this.supportPoints[j]);
          nextVals.push(this.supportValues[j]);
        }
      }
      removedTotal += toDrop.size;
      this.supportPoints = nextPts;
      this.supportValues = nextVals;

      // Recompute weights via Loewner SVD on all sample points not in supportPoints
      const suppSet = new Set(nextPts);
      const J: number[] = [];
      for (let i = 0; i < this.sampleZ.length; i++) {
        if (!suppSet.has(this.sampleZ[i])) J.push(i);
      }
      if (J.length === 0) {
        this.weights = new Array<number>(nextPts.length).fill(1 / Math.sqrt(nextPts.length));
        break;
      }
      const m = nextPts.length;
      const A: number[][] = Array.from({ length: J.length }, (_, r) => {
        const idx = J[r];
        const zr = this.sampleZ[idx];
        const fr = this.sampleF[idx];
        return Array.from({ length: m }, (_, c) => (fr - nextVals[c]) / (zr - nextPts[c]));
      });
      this.weights = smallestRightSingularVector(A).vector;
    }
    return removedTotal;
  }
}

/**
 * Padé approximation of the continuous-time delay `exp(-T * s)` (`padecoef`),
 * matching MATLAB Control System Toolbox `padecoef(T, N)`.
 *
 * Returns monic-denominator rational transfer function coefficients `{ num, den }`
 * in descending powers of `s`, where `den[0] === 1` and `num[k] = (-1)^(N - k) * den[k]`.
 *
 * @param T - Non-negative time delay
 * @param N - Non-negative integer Padé order (default `1`)
 * @returns `{ num, den }` in descending powers of `s`
 *
 * @example
 * padecoef(0.1, 1); // { num: [-1, 20], den: [1, 20] }
 * padecoef(0.1, 2); // { num: [1, -60, 1200], den: [1, 60, 1200] }
 */
export function padecoef(T: number, N = 1): PadeCoefResult {
  const delay = assertFiniteScalar('padecoef', T, 'T');
  if (delay < 0) {
    throw new RangeError('padecoef: time delay T must be non-negative');
  }
  if (typeof N !== 'number' || !Number.isInteger(N) || N < 0) {
    throw new RangeError('padecoef: order N must be a non-negative integer');
  }
  if (delay === 0 || N === 0) {
    return { num: [1], den: [1] };
  }

  // Exact overflow-safe descending-power recurrence:
  // den[0] = 1, den[j] = den[j - 1] * (N + j) * (N - j + 1) / (j * T)
  const den = new Array<number>(N + 1);
  const num = new Array<number>(N + 1);
  den[0] = 1;
  for (let j = 1; j <= N; j++) {
    den[j] = (den[j - 1] * (N + j) * (N - j + 1)) / (j * delay);
  }
  for (let j = 0; j <= N; j++) {
    const powerOfS = N - j;
    num[j] = powerOfS % 2 === 0 ? den[j] : -den[j];
  }
  return { num, den };
}
