/**
 * Piecewise polynomial representation (`PPoly`, `mkpp`, `ppmak`, `ppval`, `unmkpp`).
 *
 * Implements SciPy's `PPoly` class (power-basis piecewise polynomials with exact
 * evaluation, differentiation, antiderivative, definite integration, root finding,
 * and piece extension) alongside MATLAB's `pp`-form (`mkpp`, `ppmak`, `ppval`, `unmkpp`).
 *
 * @packageDocumentation
 */

import {
  assertFiniteArray,
  assertFiniteScalar,
  bracketSegment,
  hornerDesc,
  isNumericSequence,
  realPolynomialRoots,
  toNumericArray,
  toNumericMatrix,
  type SplineVectorInput,
} from './helpers.js';

/** Extrapolation mode for piecewise polynomials. */
export type ExtrapolateMode = boolean | 'periodic';

/**
 * MATLAB-compatible univariate piecewise polynomial (`pp`-form) structure.
 *
 * On piece `i` (`breaks[i] <= x < breaks[i + 1]`), component `r` (`0 <= r < dim`)
 * is stored in row `i * dim + r` (or row `i` when `dim === 1`) of `coefs` in
 * descending powers of `(x - breaks[i])`:
 * `coefs[row][0] * dx^(order - 1) + ... + coefs[row][order - 1]`.
 */
export interface PPForm {
  /** Discriminant identifying the MATLAB pp-form. */
  readonly form: 'pp';
  /** Strictly increasing breakpoints of length `pieces + 1`. */
  readonly breaks: number[];
  /** Coefficient rows of shape `[pieces * dim, order]` in descending local powers. */
  readonly coefs: number[][];
  /** Number of polynomial pieces (`breaks.length - 1`). */
  readonly pieces: number;
  /** Polynomial order (`degree + 1`). */
  readonly order: number;
  /** Target value dimension (`1` for scalar, `> 1` for vector-valued curves). */
  readonly dim: number;
  /** Optional extrapolation mode (`true` by default in MATLAB). */
  readonly extrapolate?: ExtrapolateMode;
}

/**
 * MATLAB-compatible tensor-product bivariate piecewise polynomial structure
 * (produced e.g. by `csapi([x, y], z)` or `ppmak([bx, by], coefs)`).
 */
export interface PPForm2D {
  /** Discriminant identifying a 2-D tensor-product pp-form. */
  readonly form: 'pp2d';
  /** Breakpoint vectors `[breaksX, breaksY]`. */
  readonly breaks: [number[], number[]];
  /**
   * 4-D coefficient tensor `coefs[ix][iy][ox][oy]` where `ox` in `0..order[0]-1`
   * and `oy` in `0..order[1]-1` are descending powers of `(x - breaksX[ix])` and
   * `(y - breaksY[iy])`.
   */
  readonly coefs: number[][][][];
  /** Piece counts `[piecesX, piecesY]`. */
  readonly pieces: [number, number];
  /** Polynomial orders `[orderX, orderY]`. */
  readonly order: [number, number];
  /** Value dimension (1 for scalar surface). */
  readonly dim: number;
}

/** Result of unpacking a piecewise polynomial via {@link unmkpp}. */
export interface UnmkppResult {
  /** Breakpoints vector. */
  breaks: number[];
  /** Coefficient matrix (`[pieces * dim, order]`). */
  coefs: number[][];
  /** Number of pieces. */
  pieces: number;
  /** Polynomial order (`degree + 1`). */
  order: number;
  /** Target dimension. */
  dim: number;
}

/** Validate strictly monotonic finite breakpoints for PPoly. */
function assertStrictMonotonic(fnName: string, xs: readonly number[]): void {
  if (xs.length < 2) {
    throw new RangeError(`${fnName}: breakpoints x must have at least 2 elements`);
  }
  assertFiniteArray(fnName, xs, 'x');
  const asc = xs[1] > xs[0];
  if (xs[1] === xs[0]) {
    throw new RangeError(`${fnName}: breakpoints x must be strictly monotonic`);
  }
  for (let i = 2; i < xs.length; i++) {
    if (asc ? !(xs[i] > xs[i - 1]) : !(xs[i] < xs[i - 1])) {
      throw new RangeError(`${fnName}: breakpoints x must be strictly monotonic`);
    }
  }
}

/** Wrap `q` periodically into `[a, b)` where `a < b`. */
function wrapPeriodic(q: number, a: number, b: number): number {
  const period = b - a;
  let r = (q - a) % period;
  if (r < 0) r += period;
  return a + r;
}

/**
 * Piecewise polynomial in the local power basis (SciPy `scipy.interpolate.PPoly` parity).
 *
 * On interval `[x[i], x[i + 1]]`, the polynomial is:
 * `S(t) = sum_{m=0}^{k-1} c[m][i] * (t - x[i])^(k - 1 - m)`.
 *
 * @example
 * const pp = new PPoly([[1, 1], [0, 2], [0, 1]], [0, 1, 2]);
 * pp.evaluate(1.5); // 2.25
 * pp.integrate(0, 2); // 8/3
 */
export class PPoly {
  /** Coefficients of shape `[order, pieces]` in descending power order. */
  public c: number[][];
  /** Strictly monotonic breakpoints of length `pieces + 1`. */
  public x: number[];
  /** Extrapolation behavior outside `[x[0], x[pieces]]`. */
  public extrapolate: ExtrapolateMode;

  /**
   * Construct a piecewise polynomial in the power basis.
   *
   * @param c - Coefficient array of shape `[k, m]` where `k` is polynomial order and `m = x.length - 1`
   * @param x - Strictly monotonic breakpoints of length `m + 1`
   * @param extrapolate - `true` (default), `false` (return `NaN` out of bounds), or `'periodic'`
   */
  public constructor(
    c: readonly (readonly number[])[],
    x: SplineVectorInput,
    extrapolate: ExtrapolateMode = true
  ) {
    const xArr = toNumericArray('PPoly', x, 'x');
    assertStrictMonotonic('PPoly', xArr);
    const cMat = toNumericMatrix('PPoly', c, 'c');
    const m = xArr.length - 1;
    if (cMat.length === 0) {
      throw new RangeError('PPoly: coefficient matrix c must have at least 1 row');
    }
    for (let r = 0; r < cMat.length; r++) {
      if (cMat[r].length !== m) {
        throw new RangeError(
          `PPoly: coefficient row ${r} has length ${cMat[r].length}, expected ${m}`
        );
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

  /** Number of polynomial intervals (`x.length - 1`). */
  public get pieces(): number {
    return this.x.length - 1;
  }

  /**
   * Evaluate the piecewise polynomial (or its `nu`-th derivative) at scalar or array `xq`.
   *
   * @param xq - Evaluation point or array of points
   * @param nu - Derivative order (`0` default; negative values compute antiderivative)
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
      throw new RangeError('PPoly.evaluate: derivative order nu must be an integer');
    }
    if (nu !== 0) {
      const target = nu > 0 ? this.derivative(nu) : this.antiderivative(-nu);
      if (typeof xq === 'number') return target.evaluate(xq, 0, extrapolate);
      return target.evaluate(xq, 0, extrapolate);
    }

    if (typeof xq === 'number') {
      return this.evalScalar(xq, extrapolate);
    }
    const pts = toNumericArray('PPoly.evaluate', xq, 'x');
    const out = new Array<number>(pts.length);
    for (let i = 0; i < pts.length; i++) {
      out[i] = this.evalScalar(pts[i], extrapolate);
    }
    return out;
  }

  /** Internal single-point power-basis evaluation. */
  private evalScalar(q: number, extrap: ExtrapolateMode): number {
    if (Number.isNaN(q)) return NaN;
    const x = this.x;
    const m = x.length - 1;
    const lo = Math.min(x[0], x[m]);
    const hi = Math.max(x[0], x[m]);
    let qe = q;
    if (extrap === 'periodic') {
      if (!Number.isFinite(q)) return NaN;
      qe = wrapPeriodic(q, lo, hi);
    } else if (extrap === false && (q < lo || q > hi)) {
      return NaN;
    }
    const idx = bracketSegment(x, qe);
    if (idx < 0) return NaN;
    const dx = qe - x[idx];
    const k = this.c.length;
    let acc = 0;
    for (let r = 0; r < k; r++) {
      acc = acc * dx + this.c[r][idx];
    }
    return acc;
  }

  /**
   * Construct a new `PPoly` representing the `nu`-th derivative of this piecewise polynomial.
   *
   * @param nu - Derivative order (default `1`; negative computes antiderivative)
   * @returns Derivative piecewise polynomial
   */
  public derivative(nu = 1): PPoly {
    if (!Number.isInteger(nu)) {
      throw new RangeError('PPoly.derivative: nu must be an integer');
    }
    if (nu === 0) {
      return new PPoly(
        this.c.map((r) => [...r]),
        [...this.x],
        this.extrapolate
      );
    }
    if (nu < 0) {
      return this.antiderivative(-nu);
    }
    const k = this.c.length;
    const m = this.x.length - 1;
    if (nu >= k) {
      return new PPoly([new Array<number>(m).fill(0)], [...this.x], this.extrapolate);
    }
    const newK = k - nu;
    const newC: number[][] = Array.from({ length: newK }, () => new Array<number>(m));
    for (let r = 0; r < newK; r++) {
      const power = k - 1 - r;
      let factor = 1;
      for (let d = 0; d < nu; d++) {
        factor *= power - d;
      }
      for (let i = 0; i < m; i++) {
        newC[r][i] = this.c[r][i] * factor;
      }
    }
    return new PPoly(newC, [...this.x], this.extrapolate);
  }

  /**
   * Construct a new `PPoly` representing the `nu`-th antiderivative of this piecewise polynomial,
   * normalized to vanish at `x[0]` and continuous at every breakpoint.
   *
   * @param nu - Antiderivative order (default `1`; negative computes derivative)
   * @returns Antiderivative piecewise polynomial
   */
  public antiderivative(nu = 1): PPoly {
    if (!Number.isInteger(nu)) {
      throw new RangeError('PPoly.antiderivative: nu must be an integer');
    }
    if (nu === 0) {
      return new PPoly(
        this.c.map((r) => [...r]),
        [...this.x],
        this.extrapolate
      );
    }
    if (nu < 0) {
      return this.derivative(-nu);
    }
    // Periodic antiderivative is no longer periodic unless mean is zero; SciPy sets extrapolate=true
    let cCurr = this.c;
    const xCurr = [...this.x];
    let extrapCurr: ExtrapolateMode = this.extrapolate;
    for (let step = 0; step < nu; step++) {
      const k = cCurr.length;
      const m = xCurr.length - 1;
      const newK = k + 1;
      const newC: number[][] = Array.from({ length: newK }, () => new Array<number>(m).fill(0));
      for (let r = 0; r < k; r++) {
        const denom = k - r;
        for (let i = 0; i < m; i++) {
          newC[r][i] = cCurr[r][i] / denom;
        }
      }
      // Continuity across breakpoints: newC[k][0] = 0; newC[k][i] = S_{i-1}(x[i])
      let accum = 0;
      for (let i = 0; i < m; i++) {
        newC[k][i] = accum;
        const dx = xCurr[i + 1] - xCurr[i];
        let val = 0;
        for (let r = 0; r <= k; r++) {
          val = val * dx + newC[r][i];
        }
        accum = val;
      }
      extrapCurr = extrapCurr === 'periodic' ? true : extrapCurr;
      cCurr = newC;
    }
    return new PPoly(cCurr, xCurr, extrapCurr);
  }

  /**
   * Compute the definite integral of this piecewise polynomial over `[a, b]`.
   *
   * @param a - Lower integration limit
   * @param b - Upper integration limit
   * @param extrapolate - Optional override for extrapolation behavior
   * @returns Definite integral value
   */
  public integrate(a: number, b: number, extrapolate: ExtrapolateMode = this.extrapolate): number {
    if (typeof a !== 'number' || typeof b !== 'number') {
      throw new TypeError('PPoly.integrate: limits a and b must be numbers');
    }
    if (Number.isNaN(a) || Number.isNaN(b)) return NaN;
    if (a === b) return 0;

    const x = this.x;
    const m = x.length - 1;
    const lo = Math.min(x[0], x[m]);
    const hi = Math.max(x[0], x[m]);

    if (extrapolate === false) {
      if (a < lo || a > hi || b < lo || b > hi) return NaN;
    }

    const anti = this.antiderivative(1);
    if (extrapolate === 'periodic') {
      if (!Number.isFinite(a) || !Number.isFinite(b)) return NaN;
      const period = hi - lo;
      const fullIntegral = anti.evaluate(hi, 0, true) - anti.evaluate(lo, 0, true);
      const nA = Math.floor((a - lo) / period);
      const nB = Math.floor((b - lo) / period);
      const rA = a - nA * period;
      const rB = b - nB * period;
      return (nB - nA) * fullIntegral + (anti.evaluate(rB, 0, true) - anti.evaluate(rA, 0, true));
    }

    return anti.evaluate(b, 0, true) - anti.evaluate(a, 0, true);
  }

  /**
   * Find all real roots of this piecewise polynomial.
   *
   * @param discontinuity - Include sign-change discontinuities at breakpoints (default `true`)
   * @param extrapolate - Include roots outside `[x[0], x[pieces]]` (default follows `this.extrapolate`)
   * @returns Sorted array of unique real roots
   */
  public roots(discontinuity = true, extrapolate?: boolean): number[] {
    const extrap = extrapolate ?? this.extrapolate !== false;
    const x = this.x;
    const m = x.length - 1;
    const k = this.c.length;
    const raw: number[] = [];

    for (let i = 0; i < m; i++) {
      const pieceCoeffs = new Array<number>(k);
      for (let r = 0; r < k; r++) pieceCoeffs[r] = this.c[r][i];
      const localRoots = realPolynomialRoots(pieceCoeffs);
      const x0 = x[i];
      const x1 = x[i + 1];
      const segLo = Math.min(x0, x1);
      const segHi = Math.max(x0, x1);
      const tol = 1e-12 * Math.max(1, segHi - segLo);

      for (const dr of localRoots) {
        const r = x0 + dr;
        const inSeg = r >= segLo - tol && r <= segHi + tol;
        const inLeftExtrap = extrap && i === 0 && (x[m] > x[0] ? r < segLo : r > segHi);
        const inRightExtrap = extrap && i === m - 1 && (x[m] > x[0] ? r > segHi : r < segLo);
        if (inSeg || inLeftExtrap || inRightExtrap) {
          raw.push(r);
        }
      }

      if (discontinuity && i > 0) {
        const leftVal = this.evalPiece(i - 1, x0);
        const rightVal = this.evalPiece(i, x0);
        if (leftVal * rightVal < 0) {
          raw.push(x0);
        }
      }
    }

    raw.sort((a, b) => a - b);
    const dedup: number[] = [];
    for (const r of raw) {
      if (
        dedup.length === 0 ||
        Math.abs(r - dedup[dedup.length - 1]) > 1e-10 * Math.max(1, Math.abs(r))
      ) {
        dedup.push(r);
      }
    }
    return dedup;
  }

  /** Evaluate piece `idx` directly at coordinate `q` (without interval search). */
  private evalPiece(idx: number, q: number): number {
    const dx = q - this.x[idx];
    let acc = 0;
    for (let r = 0; r < this.c.length; r++) {
      acc = acc * dx + this.c[r][idx];
    }
    return acc;
  }

  /**
   * Extend the piecewise polynomial in place by adding intervals to the left or right.
   *
   * @param c - Additional coefficient matrix `[kNew, mNew]`
   * @param x - Additional breakpoints (length `mNew`)
   */
  public extend(c: readonly (readonly number[])[], x: SplineVectorInput): void {
    const xAdd = toNumericArray('PPoly.extend', x, 'x');
    const cAdd = toNumericMatrix('PPoly.extend', c, 'c');
    if (xAdd.length === 0) return;
    assertFiniteArray('PPoly.extend', xAdd, 'x');
    const mAdd = xAdd.length;
    for (let r = 0; r < cAdd.length; r++) {
      if (cAdd[r].length !== mAdd) {
        throw new RangeError('PPoly.extend: c columns must match length of x');
      }
    }

    const asc = this.x[this.x.length - 1] > this.x[0];
    const appendRight = asc
      ? xAdd[0] > this.x[this.x.length - 1]
      : xAdd[0] < this.x[this.x.length - 1];
    const prependLeft = asc ? xAdd[xAdd.length - 1] < this.x[0] : xAdd[xAdd.length - 1] > this.x[0];
    if (!appendRight && !prependLeft) {
      throw new RangeError(
        'PPoly.extend: new breakpoints must lie strictly outside existing domain'
      );
    }

    const newK = Math.max(this.c.length, cAdd.length);
    const padThis = newK - this.c.length;
    const padAdd = newK - cAdd.length;
    const oldM = this.x.length - 1;
    const nextC: number[][] = Array.from({ length: newK }, (_, r) => {
      const a = r < padThis ? new Array<number>(oldM).fill(0) : this.c[r - padThis];
      const b = r < padAdd ? new Array<number>(mAdd).fill(0) : cAdd[r - padAdd];
      return appendRight ? [...a, ...b] : [...b, ...a];
    });
    const nextX = appendRight ? [...this.x, ...xAdd] : [...xAdd, ...this.x];
    assertStrictMonotonic('PPoly.extend', nextX);
    this.c = nextC;
    this.x = nextX;
  }

  /**
   * Convert this `PPoly` to a MATLAB-compatible {@link PPForm} struct.
   *
   * @returns Equivalent `PPForm`
   */
  public toPPForm(): PPForm {
    const m = this.x.length - 1;
    const k = this.c.length;
    const coefs: number[][] = Array.from({ length: m }, (_, i) => {
      const row = new Array<number>(k);
      for (let r = 0; r < k; r++) row[r] = this.c[r][i];
      return row;
    });
    return {
      form: 'pp',
      breaks: [...this.x],
      coefs,
      pieces: m,
      order: k,
      dim: 1,
      extrapolate: this.extrapolate,
    };
  }

  /**
   * Create a `PPoly` from a scalar MATLAB {@link PPForm}.
   *
   * @param pp - Scalar MATLAB `PPForm` (`dim === 1`)
   * @returns Equivalent `PPoly`
   */
  public static fromPPForm(pp: PPForm): PPoly {
    if (pp.dim !== 1) {
      throw new RangeError('PPoly.fromPPForm: only scalar (dim === 1) PPForm is supported');
    }
    const m = pp.pieces;
    const k = pp.order;
    const c: number[][] = Array.from({ length: k }, (_, r) => {
      const row = new Array<number>(m);
      for (let i = 0; i < m; i++) row[i] = pp.coefs[i][r];
      return row;
    });
    return new PPoly(c, pp.breaks, pp.extrapolate ?? true);
  }
}

/**
 * Construct a MATLAB-compatible piecewise polynomial (`pp`-form) from breakpoints and coefficients.
 *
 * Matches MATLAB `mkpp(breaks, coefs, d)`.
 *
 * @param breaks - Strictly increasing breakpoints of length `L + 1`
 * @param coefs - Coefficient matrix of shape `[d * L, k]` (or flat array of length `d * L * k`)
 * @param d - Optional target dimension (inferred from `coefs.length / L` when omitted)
 * @returns MATLAB {@link PPForm} structure
 *
 * @example
 * const pp = mkpp([0, 1, 2], [[1, 0, 0], [1, 2, 1]]);
 * ppval(pp, 1.5); // 2.25
 */
export function mkpp(
  breaks: SplineVectorInput,
  coefs: readonly (readonly number[])[] | readonly number[],
  d?: number
): PPForm {
  const brk = toNumericArray('mkpp', breaks, 'breaks');
  assertStrictMonotonic('mkpp', brk);
  const L = brk.length - 1;

  let mat: number[][];
  if (Array.isArray(coefs) && coefs.length > 0 && typeof coefs[0] === 'number') {
    const flat = toNumericArray('mkpp', coefs, 'coefs');
    const dimVal = d ?? 1;
    if (!Number.isInteger(dimVal) || dimVal < 1) {
      throw new RangeError('mkpp: dimension d must be a positive integer');
    }
    const rows = dimVal * L;
    if (flat.length % rows !== 0 || flat.length === 0) {
      throw new RangeError(`mkpp: flat coefs length ${flat.length} is not divisible by ${rows}`);
    }
    const k = flat.length / rows;
    mat = Array.from({ length: rows }, (_, i) => flat.slice(i * k, (i + 1) * k));
  } else {
    mat = toNumericMatrix('mkpp', coefs, 'coefs');
  }

  if (mat.length === 0 || mat[0].length === 0) {
    throw new RangeError('mkpp: coefs must be non-empty');
  }
  const order = mat[0].length;
  for (let i = 1; i < mat.length; i++) {
    if (mat[i].length !== order) {
      throw new RangeError('mkpp: all coefficient rows must have the same order');
    }
  }
  if (mat.length % L !== 0) {
    throw new RangeError(
      `mkpp: coefs row count (${mat.length}) must be a multiple of pieces (${L})`
    );
  }
  const dim = d ?? mat.length / L;
  if (!Number.isInteger(dim) || dim * L !== mat.length) {
    throw new RangeError(
      `mkpp: dimension d=${dim} inconsistent with coefs rows ${mat.length} and pieces ${L}`
    );
  }
  return {
    form: 'pp',
    breaks: brk,
    coefs: mat,
    pieces: L,
    order,
    dim,
  };
}

/**
 * Construct a piecewise polynomial in MATLAB Curve Fitting Toolbox `pp`-form (`ppmak`).
 *
 * Supports both univariate `(breaks, coefs, d?)` and bivariate tensor-product
 * `([breaksX, breaksY], coefs4D)` forms.
 *
 * @param breaks - Breakpoint vector (1-D) or pair `[breaksX, breaksY]` (2-D)
 * @param coefs - Coefficient matrix `[d * L, k]` (1-D) or 4-D tensor (2-D)
 * @param d - Optional target dimension for 1-D forms
 * @returns A {@link PPForm} or {@link PPForm2D}
 */
export function ppmak(
  breaks: SplineVectorInput,
  coefs: readonly (readonly number[])[] | readonly number[],
  d?: number
): PPForm;
export function ppmak(
  breaks: readonly [SplineVectorInput, SplineVectorInput],
  coefs: readonly (readonly (readonly (readonly number[])[])[])[]
): PPForm2D;
export function ppmak(
  breaks: SplineVectorInput | readonly [SplineVectorInput, SplineVectorInput],
  coefs:
    | readonly (readonly number[])[]
    | readonly number[]
    | readonly (readonly (readonly (readonly number[])[])[])[],
  d?: number
): PPForm | PPForm2D {
  if (Array.isArray(breaks) && breaks.length === 2 && isNumericSequence(breaks[0])) {
    const bx = toNumericArray('ppmak', breaks[0], 'breaks[0]');
    const by = toNumericArray('ppmak', breaks[1], 'breaks[1]');
    assertStrictMonotonic('ppmak', bx);
    assertStrictMonotonic('ppmak', by);
    const c4 = coefs as readonly (readonly (readonly (readonly number[])[])[])[];
    const px = bx.length - 1;
    const py = by.length - 1;
    if (!Array.isArray(c4) || c4.length !== px || !Array.isArray(c4[0]) || c4[0].length !== py) {
      throw new RangeError('ppmak: 2-D coefs shape must match [piecesX, piecesY, orderX, orderY]');
    }
    const ox = c4[0][0].length;
    const oy = c4[0][0][0].length;
    const cloned: number[][][][] = c4.map((a) =>
      a.map((b: readonly (readonly number[])[]) => b.map((c: readonly number[]) => [...c]))
    );
    return {
      form: 'pp2d',
      breaks: [bx, by],
      coefs: cloned,
      pieces: [px, py],
      order: [ox, oy],
      dim: 1,
    };
  }
  return mkpp(
    breaks as SplineVectorInput,
    coefs as readonly (readonly number[])[] | readonly number[],
    d
  );
}

/**
 * Unpack a piecewise polynomial (`PPForm` or `PPoly`) into its components.
 *
 * Matches MATLAB `[breaks, coefs, L, k, d] = unmkpp(pp)`.
 *
 * @param pp - Piecewise polynomial (`PPForm` or `PPoly`)
 * @returns Object `{ breaks, coefs, pieces, order, dim }`
 */
export function unmkpp(pp: PPForm | PPoly): UnmkppResult {
  if (pp instanceof PPoly) {
    const form = pp.toPPForm();
    return {
      breaks: form.breaks,
      coefs: form.coefs,
      pieces: form.pieces,
      order: form.order,
      dim: form.dim,
    };
  }
  if (!pp || typeof pp !== 'object' || pp.form !== 'pp') {
    throw new TypeError('unmkpp: expected a PPForm or PPoly');
  }
  return {
    breaks: [...pp.breaks],
    coefs: pp.coefs.map((r) => [...r]),
    pieces: pp.pieces,
    order: pp.order,
    dim: pp.dim,
  };
}

/**
 * Evaluate a 2-D tensor-product `PPForm2D` at a single `(x, y)` pair.
 *
 * @param pp - 2-D tensor-product pp-form
 * @param x - First coordinate
 * @param y - Second coordinate
 * @returns Evaluated scalar
 */
export function evalPPForm2DScalar(pp: PPForm2D, x: number, y: number): number {
  if (Number.isNaN(x) || Number.isNaN(y)) return NaN;
  const ix = bracketSegment(pp.breaks[0], x);
  const iy = bracketSegment(pp.breaks[1], y);
  const dx = x - pp.breaks[0][ix];
  const dy = y - pp.breaks[1][iy];
  const block = pp.coefs[ix][iy];
  let accX = 0;
  for (let ox = 0; ox < block.length; ox++) {
    accX = accX * dx + hornerDesc(block[ox], dy);
  }
  return accX;
}

/**
 * Evaluate a piecewise polynomial (`PPForm`, `PPForm2D`, or `PPoly`) at query point(s).
 *
 * Matches MATLAB `ppval(pp, xx)`:
 * - For scalar-valued 1-D `pp` (`dim === 1`), returns `number` for scalar `xx` and `number[]` for array `xx`.
 * - For vector-valued 1-D `pp` (`dim > 1`), returns `number[]` (length `dim`) for scalar `xx` and `number[][]` for array `xx`.
 * - For 2-D `PPForm2D`, accepts `[x, y]` scalar pair or `[xq[], yq[]]` grid pair.
 *
 * @param pp - Piecewise polynomial to evaluate
 * @param xx - Query point(s)
 * @returns Evaluated value(s)
 */
export function ppval(pp: PPForm | PPoly, xx: number): number | number[];
export function ppval(pp: PPForm | PPoly, xx: SplineVectorInput): number[] | number[][];
export function ppval(
  pp: PPForm2D,
  xx: readonly [number, number] | readonly [SplineVectorInput, SplineVectorInput]
): number | number[][];
export function ppval(
  pp: PPForm | PPForm2D | PPoly,
  xx:
    | number
    | SplineVectorInput
    | readonly [number, number]
    | readonly [SplineVectorInput, SplineVectorInput]
): number | number[] | number[][] {
  if (pp instanceof PPoly) {
    if (typeof xx === 'number') return pp.evaluate(xx);
    return pp.evaluate(xx as SplineVectorInput);
  }
  if (!pp || typeof pp !== 'object') {
    throw new TypeError('ppval: expected a PPForm, PPForm2D, or PPoly');
  }
  if (pp.form === 'pp2d') {
    if (!Array.isArray(xx) || xx.length !== 2) {
      throw new TypeError('ppval: 2-D pp-form requires [x, y] or [xs, ys] query');
    }
    if (typeof xx[0] === 'number' && typeof xx[1] === 'number') {
      return evalPPForm2DScalar(pp, xx[0], xx[1]);
    }
    const xs = toNumericArray('ppval', xx[0], 'x');
    const ys = toNumericArray('ppval', xx[1], 'y');
    return xs.map((xv) => ys.map((yv) => evalPPForm2DScalar(pp, xv, yv)));
  }
  if (pp.form !== 'pp') {
    throw new TypeError('ppval: expected a PPForm or PPoly');
  }

  const extrap = pp.extrapolate ?? true;
  const lo = Math.min(pp.breaks[0], pp.breaks[pp.pieces]);
  const hi = Math.max(pp.breaks[0], pp.breaks[pp.pieces]);

  const evalAt = (q: number): number | number[] => {
    if (Number.isNaN(q)) {
      return pp.dim === 1 ? NaN : new Array<number>(pp.dim).fill(NaN);
    }
    let qe = q;
    if (extrap === 'periodic') {
      if (!Number.isFinite(q)) {
        return pp.dim === 1 ? NaN : new Array<number>(pp.dim).fill(NaN);
      }
      qe = wrapPeriodic(q, lo, hi);
    } else if (extrap === false && (q < lo || q > hi)) {
      return pp.dim === 1 ? NaN : new Array<number>(pp.dim).fill(NaN);
    }
    const idx = bracketSegment(pp.breaks, qe);
    const dx = qe - pp.breaks[idx];
    if (pp.dim === 1) {
      return hornerDesc(pp.coefs[idx], dx);
    }
    const out = new Array<number>(pp.dim);
    for (let r = 0; r < pp.dim; r++) {
      out[r] = hornerDesc(pp.coefs[idx * pp.dim + r], dx);
    }
    return out;
  };

  if (typeof xx === 'number') {
    return evalAt(xx);
  }
  const pts = toNumericArray('ppval', xx, 'xx');
  if (pp.dim === 1) {
    return pts.map((q) => evalAt(q) as number);
  }
  return pts.map((q) => evalAt(q) as number[]);
}

/** Validate a finite integer order parameter. */
export function assertPositiveInt(fnName: string, val: unknown, label: string): number {
  const n = assertFiniteScalar(fnName, val, label);
  if (!Number.isInteger(n) || n < 1) {
    throw new RangeError(`${fnName}: ${label} must be a positive integer`);
  }
  return n;
}
