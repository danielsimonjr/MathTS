/**
 * Internal shared B-spline, linear-algebra, root-finding, and validation
 * primitives for `#1642` (`FN-NUM-6-p2`).
 *
 * Self-contained with `p2`-prefixed internal helpers so `#1642` merges cleanly
 * alongside `#1641` with zero filename or duplicate-symbol collisions.
 *
 * @packageDocumentation
 */

import { matrixVector } from '../../shared/vector-transform.js';
import {
  numberVector,
  vectorMatrixEntries,
  type VectorMatrix,
} from '@danielsimonjr/mathts-matrix/internal';
import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';

/** Vector-like numeric input accepted by `#1642` interpolation and spline APIs. */
export type P2VectorInput = readonly number[] | Float64Array | VectorMatrix;

/** Matrix-like 2-D numeric input accepted by `#1642` interpolation and spline APIs. */
export type P2MatrixInput = NativeMatrixInput<readonly (readonly number[])[]>;

/** Extrapolation policy for B-spline and piecewise-polynomial evaluators. */
export type P2ExtrapolateMode = boolean | 'periodic';

/** SciPy FITPACK-style univariate B-spline tuple `{ t, c, k }`. */
export interface P2TckTuple {
  /** Non-decreasing knot vector of length `n + k + 1`. */
  t: number[];
  /** B-spline coefficients of length `n` (or padded to `t.length` in FITPACK tuples). */
  c: number[];
  /** Non-negative spline degree (`0 <= k <= 5` for FITPACK routines). */
  k: number;
}

/** Parametric B-spline tuple `{ t, c, k }` returned by {@link splprep}. */
export interface P2ParametricTckTuple {
  /** Parameter knot vector of length `n + k + 1`. */
  t: number[];
  /** One B-spline coefficient array of length `n` per coordinate dimension. */
  c: number[][];
  /** Spline degree `k`. */
  k: number;
}

/** Minimal structural shape shared by B-spline objects (interoperates with `BSpline`). */
export interface P2BSplineLike {
  readonly t: readonly number[];
  readonly c: readonly number[] | readonly (readonly number[])[];
  readonly k: number;
  readonly extrapolate?: P2ExtrapolateMode;
}

/** Input accepted by `splder`, `splantider`, `splint`, `sproot`, `spalde`, and `splinsert`. */
export type P2TckInput =
  P2TckTuple | P2BSplineLike | readonly [P2VectorInput, P2VectorInput, number];

/** Complex root/pole value `{ re, im }` returned by rational interpolator spectral queries. */
export interface P2ComplexValue {
  /** Real part. */
  re: number;
  /** Imaginary part. */
  im: number;
}

/** Convert an array, Float64Array, or matrix vector to a fresh `number[]` with validation. */
export function p2ToVector(fnName: string, input: P2VectorInput, label = 'x'): number[] {
  if (input instanceof Float64Array) {
    return Array.from(input);
  }
  if (matrixVector(input)) {
    const entries = numberVector(fnName, vectorMatrixEntries(fnName, input));
    return Array.from(entries);
  }
  if (!Array.isArray(input)) {
    throw new TypeError(`${fnName}: ${label} must be a numeric array, Float64Array, or vector`);
  }
  const out = new Array<number>(input.length);
  for (let i = 0; i < input.length; i++) {
    const v = input[i];
    if (typeof v !== 'number') {
      throw new TypeError(`${fnName}: ${label}[${i}] must be a number`);
    }
    out[i] = v;
  }
  return out;
}

/** Convert a 2-D array or matrix to a fresh rectangular `number[][]` with validation. */
export function p2ToMatrix(fnName: string, input: P2MatrixInput, label = 'z'): number[][] {
  if (input === null || input === undefined || typeof input !== 'object') {
    throw new TypeError(`${fnName}: ${label} must be a 2-D numeric array or matrix`);
  }
  let rawRows: readonly (readonly number[])[];
  if (Array.isArray(input)) {
    rawRows = input;
  } else {
    try {
      rawRows = nativeMatrixRows(input);
    } catch {
      throw new TypeError(`${fnName}: ${label} must be a 2-D numeric array or matrix`);
    }
  }
  if (rawRows.length === 0) {
    throw new RangeError(`${fnName}: ${label} must not be empty`);
  }
  const cols = Array.isArray(rawRows[0]) ? rawRows[0].length : -1;
  if (cols <= 0) {
    throw new RangeError(`${fnName}: ${label} must have at least one column`);
  }
  const out: number[][] = new Array(rawRows.length);
  for (let i = 0; i < rawRows.length; i++) {
    const row = rawRows[i];
    if (!Array.isArray(row) || row.length !== cols) {
      throw new RangeError(`${fnName}: ${label} must be rectangular`);
    }
    const copy = new Array<number>(cols);
    for (let j = 0; j < cols; j++) {
      const v = row[j];
      if (typeof v !== 'number') {
        throw new TypeError(`${fnName}: ${label}[${i}][${j}] must be a number`);
      }
      copy[j] = v;
    }
    out[i] = copy;
  }
  return out;
}

/** Assert every entry of `arr` is finite (not NaN or ±Infinity). */
export function p2AssertFinite(fnName: string, arr: readonly number[], label = 'x'): void {
  for (let i = 0; i < arr.length; i++) {
    if (!Number.isFinite(arr[i])) {
      throw new RangeError(`${fnName}: ${label}[${i}] must be finite (got ${String(arr[i])})`);
    }
  }
}

/** Assert a scalar is a finite number. */
export function p2AssertFiniteScalar(fnName: string, val: unknown, label: string): number {
  if (typeof val !== 'number') {
    throw new TypeError(`${fnName}: ${label} must be a number`);
  }
  if (!Number.isFinite(val)) {
    throw new RangeError(`${fnName}: ${label} must be finite (got ${String(val)})`);
  }
  return val;
}

/** Assert an integer lies in `[min, max]`. */
export function p2AssertIntRange(
  fnName: string,
  val: unknown,
  min: number,
  max: number,
  label: string
): number {
  if (typeof val !== 'number' || !Number.isInteger(val)) {
    throw new TypeError(`${fnName}: ${label} must be an integer`);
  }
  if (val < min || val > max) {
    throw new RangeError(`${fnName}: ${label} must be in [${min}, ${max}] (got ${val})`);
  }
  return val;
}

/** Assert `arr` has at least `minLen` finite elements and is strictly increasing. */
export function p2AssertStrictIncreasing(
  fnName: string,
  arr: readonly number[],
  minLen: number,
  label = 'x'
): void {
  if (arr.length < minLen) {
    throw new RangeError(
      `${fnName}: ${label} must contain at least ${minLen} elements (got ${arr.length})`
    );
  }
  p2AssertFinite(fnName, arr, label);
  for (let i = 1; i < arr.length; i++) {
    if (!(arr[i] > arr[i - 1])) {
      throw new RangeError(`${fnName}: ${label} must be strictly increasing`);
    }
  }
}

/** Assert `arr` has at least `minLen` finite elements and is non-decreasing. */
export function p2AssertNonDecreasing(
  fnName: string,
  arr: readonly number[],
  minLen: number,
  label = 't'
): void {
  if (arr.length < minLen) {
    throw new RangeError(
      `${fnName}: ${label} must contain at least ${minLen} elements (got ${arr.length})`
    );
  }
  p2AssertFinite(fnName, arr, label);
  for (let i = 1; i < arr.length; i++) {
    if (arr[i] < arr[i - 1]) {
      throw new RangeError(`${fnName}: ${label} must be non-decreasing`);
    }
  }
}

/** Normalize a FITPACK `ext` parameter (`0 | 1 | 2 | 3 | string`) to numeric code `0..3`. */
export function p2NormalizeExt(fnName: string, ext: number | string | undefined): 0 | 1 | 2 | 3 {
  if (ext === undefined || ext === 0 || ext === 'extrapolate') return 0;
  if (ext === 1 || ext === 'zeros') return 1;
  if (ext === 2 || ext === 'raise') return 2;
  if (ext === 3 || ext === 'const') return 3;
  throw new RangeError(`${fnName}: invalid ext mode '${String(ext)}'`);
}

/** Unpack a `P2TckInput` (`{ t, c, k }`, `[t, c, k]`, or BSpline-like object) to `{ t, c, k }`. */
export function p2UnpackTck(fnName: string, tck: P2TckInput): P2TckTuple {
  let tRaw: P2VectorInput;
  let cRaw: P2VectorInput;
  let kRaw: number;
  if (Array.isArray(tck)) {
    if (tck.length !== 3) {
      throw new TypeError(`${fnName}: tck tuple must have length 3 ([t, c, k])`);
    }
    tRaw = tck[0];
    cRaw = tck[1];
    kRaw = tck[2];
  } else if (tck !== null && typeof tck === 'object' && 't' in tck && 'c' in tck && 'k' in tck) {
    tRaw = tck.t;
    if (Array.isArray(tck.c) && tck.c.length > 0 && Array.isArray(tck.c[0])) {
      throw new TypeError(`${fnName}: expected 1-D scalar B-spline coefficients`);
    }
    cRaw = tck.c as P2VectorInput;
    kRaw = tck.k;
  } else {
    throw new TypeError(`${fnName}: tck must be a { t, c, k } object, BSpline, or [t, c, k] tuple`);
  }
  const k = p2AssertIntRange(fnName, kRaw, 0, 20, 'k');
  const t = p2ToVector(fnName, tRaw, 't');
  const cFull = p2ToVector(fnName, cRaw, 'c');
  p2AssertNonDecreasing(fnName, t, 2 * (k + 1), 't');
  p2AssertFinite(fnName, cFull, 'c');
  const n = t.length - k - 1;
  if (cFull.length < n) {
    throw new RangeError(
      `${fnName}: need at least ${n} coefficients for t.length=${t.length} and k=${k} (got ${cFull.length})`
    );
  }
  // FITPACK tuples may pad `c` with `k + 1` trailing zeros; trim to active `n` coefficients.
  const c = cFull.slice(0, n);
  return { t, c, k };
}

/**
 * Locate active knot span `span` in `[k, n - 1]` for point `x`, where `n = t.length - k - 1`.
 * Outside `[t[k], t[n]]`, returns the nearest non-degenerate boundary span so polynomial
 * extrapolation matches SciPy's `BSpline(extrapolate=True)`.
 */
export function p2FindSpan(n: number, k: number, x: number, t: readonly number[]): number {
  const a = t[k];
  const b = t[n];
  if (x <= a) {
    let span = k;
    while (span < n - 1 && t[span] === t[span + 1]) span++;
    return span;
  }
  if (x >= b) {
    let span = n - 1;
    while (span > k && t[span] === t[span + 1]) span--;
    return span;
  }
  let lo = k;
  let hi = n;
  while (hi - lo > 1) {
    const mid = (lo + hi) >>> 1;
    if (t[mid] <= x) lo = mid;
    else hi = mid;
  }
  return lo;
}

/**
 * Evaluate the `k + 1` nonzero B-spline basis functions `B_{span-k,k}(x) ... B_{span,k}(x)`
 * via Cox-de Boor (Piegl & Tiller Algorithm A2.2).
 */
export function p2BasisFuns(span: number, x: number, k: number, t: readonly number[]): number[] {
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
  return N;
}

/**
 * Evaluate B-spline basis functions and their derivatives up to order `maxDer`
 * (Piegl & Tiller Algorithm A2.3 `DersBasisFuns`).
 *
 * Returns `ders[d][j]` = $d$-th derivative of $B_{\text{span}-k+j, k}(x)$ for `0 <= d <= maxDer`, `0 <= j <= k`.
 */
export function p2BasisDerivatives(
  span: number,
  x: number,
  k: number,
  t: readonly number[],
  maxDer: number
): number[][] {
  const nDer = Math.min(maxDer, k);
  const ders: number[][] = Array.from({ length: maxDer + 1 }, () =>
    new Array<number>(k + 1).fill(0)
  );
  const ndu: number[][] = Array.from({ length: k + 1 }, () => new Array<number>(k + 1).fill(0));
  const left = new Array<number>(k + 1).fill(0);
  const right = new Array<number>(k + 1).fill(0);
  ndu[0][0] = 1;

  for (let j = 1; j <= k; j++) {
    left[j] = x - t[span + 1 - j];
    right[j] = t[span + j] - x;
    let saved = 0;
    for (let r = 0; r < j; r++) {
      ndu[j][r] = right[r + 1] + left[j - r];
      const temp = ndu[j][r] === 0 ? 0 : ndu[r][j - 1] / ndu[j][r];
      ndu[r][j] = saved + right[r + 1] * temp;
      saved = left[j - r] * temp;
    }
    ndu[j][j] = saved;
  }
  for (let j = 0; j <= k; j++) {
    ders[0][j] = ndu[j][k];
  }

  const a: [number[], number[]] = [
    new Array<number>(k + 1).fill(0),
    new Array<number>(k + 1).fill(0),
  ];

  for (let r = 0; r <= k; r++) {
    let s1 = 0;
    let s2 = 1;
    a[0][0] = 1;
    for (let d = 1; d <= nDer; d++) {
      let val = 0;
      const rk = r - d;
      const pk = k - d;
      if (r >= d) {
        a[s2][0] = ndu[pk + 1][rk] === 0 ? 0 : a[s1][0] / ndu[pk + 1][rk];
        val = a[s2][0] * ndu[rk][pk];
      }
      const j1 = rk >= -1 ? 1 : -rk;
      const j2 = r - 1 <= pk ? d - 1 : k - r;
      for (let j = j1; j <= j2; j++) {
        const denom = ndu[pk + 1][rk + j];
        a[s2][j] = denom === 0 ? 0 : (a[s1][j] - a[s1][j - 1]) / denom;
        val += a[s2][j] * ndu[rk + j][pk];
      }
      if (r <= pk) {
        a[s2][d] = ndu[pk + 1][r] === 0 ? 0 : -a[s1][d - 1] / ndu[pk + 1][r];
        val += a[s2][d] * ndu[r][pk];
      }
      ders[d][r] = val;
      const tmp = s1;
      s1 = s2;
      s2 = tmp;
    }
  }

  let factor = k;
  for (let d = 1; d <= nDer; d++) {
    for (let j = 0; j <= k; j++) {
      ders[d][j] *= factor;
    }
    factor *= k - d;
  }
  return ders;
}

/** Exact `n`-th derivative B-spline tuple (`n >= 0`), matching `scipy.interpolate.splder`. */
export function p2BSplineDerivativeTuple(
  t: readonly number[],
  c: readonly number[],
  k: number,
  n: number
): P2TckTuple {
  if (n === 0) return { t: [...t], c: [...c], k };
  if (n > k) {
    // Zero spline of degree 0 on the original domain [t[k], t[t.length - k - 1]]
    const numCoef = t.length - k - 1;
    return { t: [t[k], t[numCoef]], c: [0], k: 0 };
  }
  let curT = [...t];
  let curC = [...c];
  let curK = k;
  for (let step = 0; step < n; step++) {
    const m = curT.length - curK - 1;
    const nextC = new Array<number>(m - 1);
    for (let i = 0; i < m - 1; i++) {
      const dt = curT[i + curK + 1] - curT[i + 1];
      nextC[i] = dt === 0 ? 0 : (curK * (curC[i + 1] - curC[i])) / dt;
    }
    curT = curT.slice(1, curT.length - 1);
    curC = nextC;
    curK -= 1;
  }
  return { t: curT, c: curC, k: curK };
}

/** Exact `n`-th antiderivative B-spline tuple (`n >= 0`), matching `scipy.interpolate.splantider`. */
export function p2BSplineAntiderivativeTuple(
  t: readonly number[],
  c: readonly number[],
  k: number,
  n: number
): P2TckTuple {
  if (n === 0) return { t: [...t], c: [...c], k };
  let curT = [...t];
  let curC = [...c];
  let curK = k;
  for (let step = 0; step < n; step++) {
    const m = curT.length - curK - 1;
    const nextT = [curT[0], ...curT, curT[curT.length - 1]];
    const nextC = new Array<number>(m + 1);
    nextC[0] = 0;
    let acc = 0;
    for (let i = 0; i < m; i++) {
      acc += (curC[i] * (curT[i + curK + 1] - curT[i])) / (curK + 1);
      nextC[i + 1] = acc;
    }
    curT = nextT;
    curC = nextC;
    curK += 1;
  }
  return { t: curT, c: curC, k: curK };
}

/** Evaluate a scalar 1-D B-spline `(t, c, k)` (or its `nu`-th derivative) at scalar `x`. */
export function p2EvalBSpline1D(
  t: readonly number[],
  c: readonly number[],
  k: number,
  x: number,
  nu = 0,
  extrapolate: P2ExtrapolateMode = true
): number {
  if (Number.isNaN(x)) return NaN;
  const n = t.length - k - 1;
  const a = t[k];
  const b = t[n];

  let xe = x;
  if (extrapolate === 'periodic') {
    if (!Number.isFinite(x)) return NaN;
    const period = b - a;
    if (period <= 0) return nu === 0 ? (c[0] ?? 0) : 0;
    let r = (x - a) % period;
    if (r < 0) r += period;
    xe = a + r;
  } else if (extrapolate === false && (x < a || x > b)) {
    return NaN;
  }

  if (nu < 0) {
    const anti = p2BSplineAntiderivativeTuple(t, c, k, -nu);
    return p2EvalBSpline1D(anti.t, anti.c, anti.k, xe, 0, extrapolate);
  }
  if (nu > k) return 0;

  const span = p2FindSpan(n, k, xe, t);
  if (nu === 0) {
    const N = p2BasisFuns(span, xe, k, t);
    let val = 0;
    for (let j = 0; j <= k; j++) val += N[j] * c[span - k + j];
    return val;
  }
  const ders = p2BasisDerivatives(span, xe, k, t, nu);
  let val = 0;
  for (let j = 0; j <= k; j++) val += ders[nu][j] * c[span - k + j];
  return val;
}

/** Evaluate a scalar B-spline with FITPACK `ext` mode (`0`: extrap, `1`: zeros, `2`: raise, `3`: const). */
export function p2EvalBSplineExt(
  fnName: string,
  t: readonly number[],
  c: readonly number[],
  k: number,
  x: number,
  nu: number,
  ext: 0 | 1 | 2 | 3
): number {
  if (Number.isNaN(x)) return NaN;
  const n = t.length - k - 1;
  const a = t[k];
  const b = t[n];
  if (x < a || x > b) {
    if (ext === 1) return 0;
    if (ext === 2) {
      throw new RangeError(`${fnName}: x=${x} is outside spline domain [${a}, ${b}]`);
    }
    if (ext === 3) {
      if (nu > 0) return 0;
      return p2EvalBSpline1D(t, c, k, x < a ? a : b, 0, true);
    }
  }
  return p2EvalBSpline1D(t, c, k, x, nu, true);
}

/** Exact definite integral of scalar B-spline `(t, c, k)` over `[a, b]`. */
export function p2BSplineIntegrate(
  t: readonly number[],
  c: readonly number[],
  k: number,
  a: number,
  b: number,
  extrapolate: P2ExtrapolateMode = false
): number {
  if (Number.isNaN(a) || Number.isNaN(b)) return NaN;
  const n = t.length - k - 1;
  const domA = t[k];
  const domB = t[n];

  let lo = a;
  let hi = b;
  let sign = 1;
  if (lo > hi) {
    const tmp = lo;
    lo = hi;
    hi = tmp;
    sign = -1;
  }
  if (extrapolate === false) {
    if (hi <= domA || lo >= domB) return 0;
    lo = Math.max(lo, domA);
    hi = Math.min(hi, domB);
  }
  if (lo === hi) return 0;

  if (extrapolate === 'periodic') {
    const period = domB - domA;
    if (period <= 0) return 0;
    const anti = p2BSplineAntiderivativeTuple(t, c, k, 1);
    const fullPeriod =
      p2EvalBSpline1D(anti.t, anti.c, anti.k, domB, 0, true) -
      p2EvalBSpline1D(anti.t, anti.c, anti.k, domA, 0, true);
    const shiftLo = Math.floor((lo - domA) / period);
    const shiftHi = Math.floor((hi - domA) / period);
    const remLo = lo - shiftLo * period;
    const remHi = hi - shiftHi * period;
    const total =
      (shiftHi - shiftLo) * fullPeriod +
      p2EvalBSpline1D(anti.t, anti.c, anti.k, remHi, 0, true) -
      p2EvalBSpline1D(anti.t, anti.c, anti.k, remLo, 0, true);
    return sign * total;
  }

  const anti = p2BSplineAntiderivativeTuple(t, c, k, 1);
  const val =
    p2EvalBSpline1D(anti.t, anti.c, anti.k, hi, 0, true) -
    p2EvalBSpline1D(anti.t, anti.c, anti.k, lo, 0, true);
  return sign * val;
}

/** Insert a single knot `x` into B-spline `(t, c, k)` using Boehm's algorithm. */
export function p2InsertKnotOnce(
  t: readonly number[],
  c: readonly number[],
  k: number,
  x: number
): P2TckTuple {
  const n = t.length - k - 1;
  // Locate index `l` such that t[l] <= x < t[l + 1] (or rightmost span if x === t[n])
  let l = k;
  if (x >= t[n]) {
    l = n - 1;
    while (l > k && t[l] === t[l + 1]) l--;
  } else {
    let lo = k;
    let hi = n;
    while (hi - lo > 1) {
      const mid = (lo + hi) >>> 1;
      if (t[mid] <= x) lo = mid;
      else hi = mid;
    }
    l = lo;
  }

  const newT = new Array<number>(t.length + 1);
  for (let i = 0; i <= l; i++) newT[i] = t[i];
  newT[l + 1] = x;
  for (let i = l + 1; i < t.length; i++) newT[i + 1] = t[i];

  const newC = new Array<number>(n + 1);
  for (let i = 0; i <= l - k; i++) {
    newC[i] = c[i];
  }
  for (let i = l - k + 1; i <= l; i++) {
    const denom = t[i + k] - t[i];
    const alpha = denom === 0 ? 0 : (x - t[i]) / denom;
    newC[i] = alpha * c[i] + (1 - alpha) * c[i - 1];
  }
  for (let i = l + 1; i <= n; i++) {
    newC[i] = c[i - 1];
  }
  return { t: newT, c: newC, k };
}

/** Build the `m x n` B-spline collocation/design matrix at sites `x`. */
export function p2BuildDesignMatrix(
  x: readonly number[],
  t: readonly number[],
  k: number
): number[][] {
  const m = x.length;
  const n = t.length - k - 1;
  const A: number[][] = Array.from({ length: m }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < m; i++) {
    const span = p2FindSpan(n, k, x[i], t);
    const N = p2BasisFuns(span, x[i], k, t);
    for (let j = 0; j <= k; j++) {
      A[i][span - k + j] = N[j];
    }
  }
  return A;
}

/** Build clamped knot vector `[a]*(k+1) + interior + [b]*(k+1)`. */
export function p2ClampedKnots(
  a: number,
  b: number,
  interior: readonly number[],
  k: number
): number[] {
  const out = new Array<number>(interior.length + 2 * (k + 1));
  for (let i = 0; i <= k; i++) out[i] = a;
  for (let i = 0; i < interior.length; i++) out[k + 1 + i] = interior[i];
  const tailStart = k + 1 + interior.length;
  for (let i = 0; i <= k; i++) out[tailStart + i] = b;
  return out;
}

/** Build interpolating B-spline knots for sites `x` and degree `k` (not-a-knot for odd `k`, averaging for even). */
export function p2NotAKnotKnots(x: readonly number[], k: number, a?: number, b?: number): number[] {
  const n = x.length;
  const x0 = a ?? x[0];
  const xN = b ?? x[n - 1];
  const numInterior = n - k - 1;
  if (numInterior <= 0) {
    return p2ClampedKnots(x0, xN, [], k);
  }
  const interior = new Array<number>(numInterior);
  if (k % 2 === 1) {
    const offset = (k + 1) / 2;
    for (let j = 0; j < numInterior; j++) {
      interior[j] = x[offset + j];
    }
  } else {
    const offset = k / 2;
    for (let j = 0; j < numInterior; j++) {
      interior[j] = 0.5 * (x[offset + j] + x[offset + j + 1]);
    }
  }
  return p2ClampedKnots(x0, xN, interior, k);
}

/** Solve a square dense linear system `A x = b` via Gaussian elimination with partial pivoting. */
export function p2SolveDense(A: readonly (readonly number[])[], b: readonly number[]): number[] {
  const n = b.length;
  const M: number[][] = Array.from({ length: n }, (_, i) => [...A[i], b[i]]);
  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let pivotAbs = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const v = Math.abs(M[r][col]);
      if (v > pivotAbs) {
        pivotAbs = v;
        pivotRow = r;
      }
    }
    if (pivotAbs === 0 || !Number.isFinite(pivotAbs)) {
      throw new RangeError('p2SolveDense: singular or ill-conditioned linear system');
    }
    if (pivotRow !== col) {
      const tmp = M[col];
      M[col] = M[pivotRow];
      M[pivotRow] = tmp;
    }
    const diag = M[col][col];
    for (let r = col + 1; r < n; r++) {
      const factor = M[r][col] / diag;
      if (factor === 0) continue;
      M[r][col] = 0;
      for (let c = col + 1; c <= n; c++) {
        M[r][c] -= factor * M[col][c];
      }
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let sum = M[i][n];
    for (let j = i + 1; j < n; j++) {
      sum -= M[i][j] * x[j];
    }
    x[i] = sum / M[i][i];
  }
  return x;
}

/**
 * Solve a banded linear system `A x = b` with `kl` sub-diagonals and `ku` super-diagonals.
 * `ab` uses LAPACK/SciPy band storage of shape `[kl + ku + 1][n]` where `ab[ku + i - j][j] = A[i][j]`.
 */
export function p2SolveBanded(
  kl: number,
  ku: number,
  ab: readonly (readonly number[])[],
  b: readonly number[]
): number[] {
  const n = b.length;
  // Build compact banded LU with partial pivoting using work array of height `2 * kl + ku + 1`
  const ld = 2 * kl + ku + 1;
  const work: number[][] = Array.from({ length: ld }, () => new Array<number>(n).fill(0));
  for (let row = 0; row < kl + ku + 1; row++) {
    for (let j = 0; j < n; j++) {
      work[kl + row][j] = ab[row][j];
    }
  }
  const rhs = [...b];
  const diagIdx = kl + ku;

  for (let k = 0; k < n; k++) {
    const maxOffset = Math.min(kl, n - 1 - k);
    let pivOffset = 0;
    let pivVal = Math.abs(work[diagIdx][k]);
    for (let o = 1; o <= maxOffset; o++) {
      const v = Math.abs(work[diagIdx + o][k]);
      if (v > pivVal) {
        pivVal = v;
        pivOffset = o;
      }
    }
    if (pivVal === 0 || !Number.isFinite(pivVal)) {
      throw new RangeError('p2SolveBanded: singular banded matrix');
    }
    const maxCol = Math.min(n - 1, k + ku + kl);
    if (pivOffset !== 0) {
      for (let j = k; j <= maxCol; j++) {
        const r1 = diagIdx + k - j;
        const r2 = diagIdx + k + pivOffset - j;
        const tmp = work[r1][j];
        work[r1][j] = work[r2][j];
        work[r2][j] = tmp;
      }
      const tmpB = rhs[k];
      rhs[k] = rhs[k + pivOffset];
      rhs[k + pivOffset] = tmpB;
    }
    const diag = work[diagIdx][k];
    for (let o = 1; o <= maxOffset; o++) {
      const factor = work[diagIdx + o][k] / diag;
      if (factor === 0) continue;
      work[diagIdx + o][k] = 0;
      for (let j = k + 1; j <= maxCol; j++) {
        const rTarget = diagIdx + k + o - j;
        const rPivot = diagIdx + k - j;
        work[rTarget][j] -= factor * work[rPivot][j];
      }
      rhs[k + o] -= factor * rhs[k];
    }
  }

  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let sum = rhs[i];
    const jMax = Math.min(n - 1, i + kl + ku);
    for (let j = i + 1; j <= jMax; j++) {
      sum -= work[diagIdx + i - j][j] * x[j];
    }
    x[i] = sum / work[diagIdx][i];
  }
  return x;
}

/**
 * Solve weighted linear least squares `min_c || W (A c - y) ||_2^2` via Householder QR,
 * falling back to damped normal equations if a column is rank-deficient.
 */
export function p2SolveWeightedLSQ(
  A: readonly (readonly number[])[],
  y: readonly number[],
  w?: readonly number[],
  ridge = 0
): number[] {
  const m = A.length;
  const n = A[0].length;
  const R: number[][] = Array.from({ length: m }, (_, i) => {
    const wi = w !== undefined ? w[i] : 1;
    const row = new Array<number>(n);
    for (let j = 0; j < n; j++) row[j] = A[i][j] * wi;
    return row;
  });
  const qty = new Array<number>(m);
  for (let i = 0; i < m; i++) {
    qty[i] = y[i] * (w !== undefined ? w[i] : 1);
  }

  if (ridge > 0 || m < n) {
    return p2SolveNormalRidge(R, qty, Math.max(ridge, 1e-14));
  }

  // Householder QR factorization in-place on R (m >= n)
  let maxDiag = 0;
  for (let k = 0; k < n; k++) {
    let normSq = 0;
    for (let i = k; i < m; i++) normSq += R[i][k] * R[i][k];
    const norm = Math.sqrt(normSq);
    if (norm === 0) continue;
    const alpha = R[k][k] >= 0 ? -norm : norm;
    const v0 = R[k][k] - alpha;
    let vNormSq = v0 * v0;
    for (let i = k + 1; i < m; i++) vNormSq += R[i][k] * R[i][k];
    if (vNormSq === 0) continue;
    const beta = 2 / vNormSq;
    // Reflect remaining columns of R
    for (let j = k + 1; j < n; j++) {
      let dot = v0 * R[k][j];
      for (let i = k + 1; i < m; i++) dot += R[i][k] * R[i][j];
      const scale = beta * dot;
      R[k][j] -= scale * v0;
      for (let i = k + 1; i < m; i++) R[i][j] -= scale * R[i][k];
    }
    // Reflect RHS
    let dotY = v0 * qty[k];
    for (let i = k + 1; i < m; i++) dotY += R[i][k] * qty[i];
    const scaleY = beta * dotY;
    qty[k] -= scaleY * v0;
    for (let i = k + 1; i < m; i++) qty[i] -= scaleY * R[i][k];

    R[k][k] = alpha;
    for (let i = k + 1; i < m; i++) R[i][k] = 0;
    if (Math.abs(alpha) > maxDiag) maxDiag = Math.abs(alpha);
  }

  const tol = Math.max(m, n) * 1e-13 * (maxDiag || 1);
  let rankDeficient = false;
  for (let k = 0; k < n; k++) {
    if (Math.abs(R[k][k]) <= tol) {
      rankDeficient = true;
      break;
    }
  }
  if (rankDeficient) {
    // Reconstruct original weighted system and solve via damped normal equations
    const WA: number[][] = Array.from({ length: m }, (_, i) => {
      const wi = w !== undefined ? w[i] : 1;
      return A[i].map((v) => v * wi);
    });
    const wy = y.map((v, i) => v * (w !== undefined ? w[i] : 1));
    return p2SolveNormalRidge(WA, wy, 1e-12 * (maxDiag * maxDiag || 1));
  }

  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let sum = qty[i];
    for (let j = i + 1; j < n; j++) sum -= R[i][j] * x[j];
    x[i] = sum / R[i][i];
  }
  return x;
}

/** Solve damped normal equations `(B^T B + lambda I) c = B^T rhs`. */
export function p2SolveNormalRidge(
  B: readonly (readonly number[])[],
  rhs: readonly number[],
  lambda: number
): number[] {
  const m = B.length;
  const n = B[0].length;
  const G: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const g = new Array<number>(n).fill(0);
  for (let i = 0; i < m; i++) {
    const row = B[i];
    const yi = rhs[i];
    for (let j = 0; j < n; j++) {
      const rj = row[j];
      if (rj === 0) continue;
      g[j] += rj * yi;
      for (let l = j; l < n; l++) {
        G[j][l] += rj * row[l];
      }
    }
  }
  for (let j = 0; j < n; j++) {
    G[j][j] += lambda;
    for (let l = 0; l < j; l++) G[j][l] = G[l][j];
  }
  return p2SolveDense(G, g);
}

/**
 * Solve all real roots of `a*u^3 + b*u^2 + c*u + d = 0` inside `[0, h]` (with Newton polish).
 * Used for exact cubic B-spline root finding (`sproot`).
 */
export function p2CubicRealRootsInInterval(
  a: number,
  b: number,
  c: number,
  d: number,
  h: number
): number[] {
  const scale = Math.max(
    Math.abs(a) * h * h * h,
    Math.abs(b) * h * h,
    Math.abs(c) * h,
    Math.abs(d),
    1
  );
  const eps = 1e-13 * scale;
  const raw: number[] = [];

  if (Math.abs(a) <= (1e-14 * scale) / Math.max(h * h * h, 1e-30)) {
    // Quadratic or linear
    if (Math.abs(b) <= (1e-14 * scale) / Math.max(h * h, 1e-30)) {
      if (Math.abs(c) > (1e-14 * scale) / Math.max(h, 1e-30)) {
        raw.push(-d / c);
      }
    } else {
      const disc = c * c - 4 * b * d;
      if (disc >= -eps * Math.abs(b)) {
        const s = Math.sqrt(Math.max(0, disc));
        raw.push((-c - s) / (2 * b), (-c + s) / (2 * b));
      }
    }
  } else {
    // Depressed cubic: u = z - b / (3a) -> z^3 + p z + q = 0
    const b1 = b / a;
    const c1 = c / a;
    const d1 = d / a;
    const shift = b1 / 3;
    const p = c1 - (b1 * b1) / 3;
    const q = (2 * b1 * b1 * b1) / 27 - (b1 * c1) / 3 + d1;
    const disc = (q * q) / 4 + (p * p * p) / 27;

    if (disc > 1e-24) {
      const s = Math.sqrt(disc);
      raw.push(Math.cbrt(-q / 2 + s) + Math.cbrt(-q / 2 - s) - shift);
    } else if (disc < -1e-24) {
      const r = Math.sqrt(Math.max(0, -(p * p * p) / 27));
      const cosArg = Math.max(-1, Math.min(1, -q / (2 * r)));
      const phi = Math.acos(cosArg);
      const twoSqrt = 2 * Math.sqrt(Math.max(0, -p / 3));
      raw.push(
        twoSqrt * Math.cos(phi / 3) - shift,
        twoSqrt * Math.cos((phi + 2 * Math.PI) / 3) - shift,
        twoSqrt * Math.cos((phi + 4 * Math.PI) / 3) - shift
      );
    } else {
      const u1 = Math.cbrt(-q / 2);
      raw.push(2 * u1 - shift, -u1 - shift);
    }
  }

  // Polish each candidate in [-1e-10*h, h*(1 + 1e-10)] via safeguarded Newton steps
  const margin = 1e-9 * Math.max(h, 1);
  const out: number[] = [];
  for (let u of raw) {
    if (!Number.isFinite(u) || u < -margin || u > h + margin) continue;
    for (let it = 0; it < 12; it++) {
      const f = ((a * u + b) * u + c) * u + d;
      const df = (3 * a * u + 2 * b) * u + c;
      if (Math.abs(f) <= 1e-15 * scale || Math.abs(df) <= 1e-30) break;
      const next = u - f / df;
      if (!Number.isFinite(next)) break;
      u = next;
    }
    const fFinal = ((a * u + b) * u + c) * u + d;
    if (
      u >= -1e-11 * Math.max(h, 1) &&
      u <= h + 1e-11 * Math.max(h, 1) &&
      Math.abs(fFinal) <= 1e-7 * scale
    ) {
      const clamped = Math.max(0, Math.min(h, u));
      out.push(clamped);
    }
  }
  return out;
}

/**
 * Find all real roots of a cubic (`k === 3`) B-spline on `[t[k], t[n]]` via exact local
 * Taylor-power conversion and depressed-cubic solving on each non-empty knot interval.
 */
export function p2CubicBSplineRoots(t: readonly number[], c: readonly number[]): number[] {
  const k = 3;
  const n = t.length - k - 1;
  const roots: number[] = [];

  for (let span = k; span < n; span++) {
    const x0 = t[span];
    const x1 = t[span + 1];
    const h = x1 - x0;
    if (h <= 0) continue;

    // Evaluate spline and its 1st, 2nd, 3rd derivatives at the left endpoint x0^+ of this span
    const ders = p2BasisDerivatives(span, x0, k, t, 3);
    let d0 = 0;
    let d1 = 0;
    let d2 = 0;
    let d3 = 0;
    for (let j = 0; j <= k; j++) {
      const cj = c[span - k + j];
      d0 += ders[0][j] * cj;
      d1 += ders[1][j] * cj;
      d2 += ders[2][j] * cj;
      d3 += ders[3][j] * cj;
    }
    // Taylor form on u = x - x0 in [0, h]: (d3/6) u^3 + (d2/2) u^2 + d1 u + d0
    const localRoots = p2CubicRealRootsInInterval(d3 / 6, d2 / 2, d1, d0, h);
    for (const u of localRoots) {
      roots.push(x0 + u);
    }
  }

  roots.sort((a, b) => a - b);
  const dedup: number[] = [];
  const domScale = Math.max(Math.abs(t[n] - t[k]), 1);
  const tol = 1e-10 * domScale;
  for (const r of roots) {
    if (dedup.length === 0 || Math.abs(r - dedup[dedup.length - 1]) > tol) {
      dedup.push(r);
    }
  }
  return dedup;
}

/**
 * Compute all complex eigenvalues of a real dense matrix via Hessenberg reduction
 * and Francis double-shift QR iteration. Used for exact poles and roots of
 * barycentric rational interpolators ({@link FloaterHormannInterpolator}).
 */
export function p2RealMatrixEigenvalues(M: readonly (readonly number[])[]): P2ComplexValue[] {
  const n = M.length;
  if (n === 0) return [];
  if (n === 1) return [{ re: M[0][0], im: 0 }];

  const H: number[][] = Array.from({ length: n }, (_, i) => [...M[i]]);

  // Step 1: Reduce H to upper Hessenberg form via Householder reflections
  for (let k = 0; k < n - 2; k++) {
    let normSq = 0;
    for (let i = k + 1; i < n; i++) normSq += H[i][k] * H[i][k];
    const norm = Math.sqrt(normSq);
    if (norm === 0) continue;
    const alpha = H[k + 1][k] >= 0 ? -norm : norm;
    const v = new Array<number>(n - k - 1);
    v[0] = H[k + 1][k] - alpha;
    for (let i = 1; i < v.length; i++) v[i] = H[k + 1 + i][k];
    let vNormSq = 0;
    for (let i = 0; i < v.length; i++) vNormSq += v[i] * v[i];
    if (vNormSq === 0) continue;
    const beta = 2 / vNormSq;

    // H <- (I - beta v v^T) H
    for (let j = k; j < n; j++) {
      let dot = 0;
      for (let i = 0; i < v.length; i++) dot += v[i] * H[k + 1 + i][j];
      const s = beta * dot;
      for (let i = 0; i < v.length; i++) H[k + 1 + i][j] -= s * v[i];
    }
    // H <- H (I - beta v v^T)
    for (let i = 0; i < n; i++) {
      let dot = 0;
      for (let j = 0; j < v.length; j++) dot += H[i][k + 1 + j] * v[j];
      const s = beta * dot;
      for (let j = 0; j < v.length; j++) H[i][k + 1 + j] -= s * v[j];
    }
    for (let i = k + 2; i < n; i++) H[i][k] = 0;
  }

  // Step 2: Francis implicit double-shift QR
  const eigs: P2ComplexValue[] = [];
  let hi = n - 1;
  let totalIter = 0;
  const maxIter = 80 * n;

  while (hi >= 0 && totalIter < maxIter) {
    if (hi === 0) {
      eigs.push({ re: H[0][0], im: 0 });
      break;
    }

    // Find lowest index `lo` of active unreduced subblock
    let lo = hi;
    while (lo > 0) {
      const scale = Math.abs(H[lo - 1][lo - 1]) + Math.abs(H[lo][lo]);
      if (Math.abs(H[lo][lo - 1]) <= 1e-14 * (scale === 0 ? 1 : scale)) {
        H[lo][lo - 1] = 0;
        break;
      }
      lo--;
    }

    if (lo === hi) {
      eigs.push({ re: H[hi][hi], im: 0 });
      hi--;
      continue;
    }
    if (lo === hi - 1) {
      const a = H[lo][lo];
      const b = H[lo][hi];
      const c = H[hi][lo];
      const d = H[hi][hi];
      const tr = a + d;
      const det = a * d - b * c;
      const disc = tr * tr - 4 * det;
      if (disc >= 0) {
        const s = Math.sqrt(disc);
        eigs.push({ re: 0.5 * (tr + s), im: 0 }, { re: 0.5 * (tr - s), im: 0 });
      } else {
        const s = Math.sqrt(-disc);
        eigs.push({ re: 0.5 * tr, im: 0.5 * s }, { re: 0.5 * tr, im: -0.5 * s });
      }
      hi -= 2;
      continue;
    }

    totalIter++;
    // Exceptional shift every 15 iterations to break symmetry
    let s: number;
    let tShift: number;
    if (totalIter % 15 === 0) {
      const w = Math.abs(H[hi][hi - 1]) + Math.abs(H[hi - 1][hi - 2]);
      s = 1.5 * w;
      tShift = w * w;
    } else {
      s = H[hi - 1][hi - 1] + H[hi][hi];
      tShift = H[hi - 1][hi - 1] * H[hi][hi] - H[hi - 1][hi] * H[hi][hi - 1];
    }

    // First column of (H - s_1 I)(H - s_2 I)
    let x = H[lo][lo] * H[lo][lo] + H[lo][lo + 1] * H[lo + 1][lo] - s * H[lo][lo] + tShift;
    let y = H[lo + 1][lo] * (H[lo][lo] + H[lo + 1][lo + 1] - s);
    let z = H[lo + 1][lo] * H[lo + 2][lo + 1];

    for (let k = lo; k <= hi - 1; k++) {
      const last = k === hi - 1;
      const len = last ? 2 : 3;
      const vec = last ? [x, y] : [x, y, z];
      let n2 = 0;
      for (let i = 0; i < len; i++) n2 += vec[i] * vec[i];
      const nm = Math.sqrt(n2);
      if (nm > 0) {
        const alpha = vec[0] >= 0 ? -nm : nm;
        vec[0] -= alpha;
        let v2 = 0;
        for (let i = 0; i < len; i++) v2 += vec[i] * vec[i];
        if (v2 > 0) {
          const beta = 2 / v2;
          const colStart = Math.max(lo, k - 1);
          for (let j = colStart; j < n; j++) {
            let dot = 0;
            for (let i = 0; i < len; i++) dot += vec[i] * H[k + i][j];
            const sc = beta * dot;
            for (let i = 0; i < len; i++) H[k + i][j] -= sc * vec[i];
          }
          const rowEnd = Math.min(hi, k + 3);
          for (let i = 0; i <= rowEnd; i++) {
            let dot = 0;
            for (let j = 0; j < len; j++) dot += H[i][k + j] * vec[j];
            const sc = beta * dot;
            for (let j = 0; j < len; j++) H[i][k + j] -= sc * vec[j];
          }
        }
      }
      if (k + 1 < hi) {
        x = H[k + 1][k];
        y = H[k + 2][k];
        z = k + 3 <= hi ? H[k + 3][k] : 0;
      }
    }
  }
  return eigs;
}

/**
 * Reusable univariate (or vector-valued) B-spline object returned by
 * {@link make_lsq_spline}, {@link make_smoothing_spline}, {@link make_splrep}, and {@link make_splprep}.
 *
 * Implements the standard SciPy `BSpline` interface (`t`, `c`, `k`, `extrapolate`,
 * `evaluate`, `derivative`, `antiderivative`, `integrate`, `roots`) and is structurally
 * compatible with `P2TckInput` and `#1641`'s `BSpline`.
 */
export class P2BSpline {
  /** Knot vector of length `n + k + 1`. */
  public readonly t: number[];
  /** Coefficients (`number[]` for scalar splines; `number[][]` `[n, dim]` for parametric splines). */
  public readonly c: number[] | number[][];
  /** Spline degree. */
  public readonly k: number;
  /** Extrapolation policy. */
  public readonly extrapolate: P2ExtrapolateMode;
  private readonly vectorValued: boolean;

  /** Construct a B-spline object from validated knots `t`, coefficients `c`, and degree `k`. */
  public constructor(
    t: readonly number[],
    c: readonly number[] | readonly (readonly number[])[],
    k: number,
    extrapolate: P2ExtrapolateMode = true
  ) {
    this.t = [...t];
    this.k = k;
    this.extrapolate = extrapolate;
    if (c.length > 0 && Array.isArray(c[0])) {
      this.vectorValued = true;
      this.c = (c as readonly (readonly number[])[]).map((row) => [...row]);
    } else {
      this.vectorValued = false;
      this.c = [...(c as readonly number[])];
    }
  }

  /** Evaluate the spline (or its `nu`-th derivative) at scalar `x` or vector `x`. */
  public evaluate(x: number, nu?: number, extrapolate?: P2ExtrapolateMode): number | number[];
  public evaluate(
    x: P2VectorInput,
    nu?: number,
    extrapolate?: P2ExtrapolateMode
  ): number[] | number[][];
  public evaluate(
    x: number | P2VectorInput,
    nu = 0,
    extrapolate: P2ExtrapolateMode = this.extrapolate
  ): number | number[] | number[][] {
    const nuInt = p2AssertIntRange('P2BSpline.evaluate', nu, -20, 20, 'nu');
    if (this.vectorValued) {
      const cMat = this.c as number[][];
      const dim = cMat[0].length;
      const n = cMat.length;
      const cols: number[][] = Array.from({ length: dim }, (_, d) =>
        Array.from({ length: n }, (__, i) => cMat[i][d])
      );
      if (typeof x === 'number') {
        return cols.map((col) => p2EvalBSpline1D(this.t, col, this.k, x, nuInt, extrapolate));
      }
      const xs = p2ToVector('P2BSpline.evaluate', x, 'x');
      return xs.map((xi) =>
        cols.map((col) => p2EvalBSpline1D(this.t, col, this.k, xi, nuInt, extrapolate))
      );
    }
    const cVec = this.c as number[];
    if (typeof x === 'number') {
      return p2EvalBSpline1D(this.t, cVec, this.k, x, nuInt, extrapolate);
    }
    const xs = p2ToVector('P2BSpline.evaluate', x, 'x');
    return xs.map((xi) => p2EvalBSpline1D(this.t, cVec, this.k, xi, nuInt, extrapolate));
  }

  /** Return the `nu`-th derivative as a new {@link P2BSpline}. */
  public derivative(nu = 1): P2BSpline {
    const n = p2AssertIntRange('P2BSpline.derivative', nu, -20, 20, 'nu');
    if (n < 0) return this.antiderivative(-n);
    if (this.vectorValued) {
      const cMat = this.c as number[][];
      const dim = cMat[0].length;
      const nCoef = cMat.length;
      const derivedCols = Array.from({ length: dim }, (_, d) =>
        p2BSplineDerivativeTuple(
          this.t,
          Array.from({ length: nCoef }, (__, i) => cMat[i][d]),
          this.k,
          n
        )
      );
      const outN = derivedCols[0].c.length;
      const outC: number[][] = Array.from({ length: outN }, (_, i) =>
        Array.from({ length: dim }, (__, d) => derivedCols[d].c[i])
      );
      return new P2BSpline(derivedCols[0].t, outC, derivedCols[0].k, this.extrapolate);
    }
    const d = p2BSplineDerivativeTuple(this.t, this.c as number[], this.k, n);
    return new P2BSpline(d.t, d.c, d.k, this.extrapolate);
  }

  /** Return the `nu`-th antiderivative as a new {@link P2BSpline}. */
  public antiderivative(nu = 1): P2BSpline {
    const n = p2AssertIntRange('P2BSpline.antiderivative', nu, -20, 20, 'nu');
    if (n < 0) return this.derivative(-n);
    if (this.vectorValued) {
      const cMat = this.c as number[][];
      const dim = cMat[0].length;
      const nCoef = cMat.length;
      const antiCols = Array.from({ length: dim }, (_, d) =>
        p2BSplineAntiderivativeTuple(
          this.t,
          Array.from({ length: nCoef }, (__, i) => cMat[i][d]),
          this.k,
          n
        )
      );
      const outN = antiCols[0].c.length;
      const outC: number[][] = Array.from({ length: outN }, (_, i) =>
        Array.from({ length: dim }, (__, d) => antiCols[d].c[i])
      );
      return new P2BSpline(antiCols[0].t, outC, antiCols[0].k, this.extrapolate);
    }
    const a = p2BSplineAntiderivativeTuple(this.t, this.c as number[], this.k, n);
    return new P2BSpline(a.t, a.c, a.k, this.extrapolate);
  }

  /** Compute the exact definite integral over `[a, b]`. */
  public integrate(
    a: number,
    b: number,
    extrapolate: P2ExtrapolateMode = this.extrapolate
  ): number | number[] {
    p2AssertFiniteScalar('P2BSpline.integrate', a, 'a');
    p2AssertFiniteScalar('P2BSpline.integrate', b, 'b');
    if (this.vectorValued) {
      const cMat = this.c as number[][];
      const dim = cMat[0].length;
      const nCoef = cMat.length;
      return Array.from({ length: dim }, (_, d) =>
        p2BSplineIntegrate(
          this.t,
          Array.from({ length: nCoef }, (__, i) => cMat[i][d]),
          this.k,
          a,
          b,
          extrapolate
        )
      );
    }
    return p2BSplineIntegrate(this.t, this.c as number[], this.k, a, b, extrapolate);
  }

  /** Return all real roots on `[t[k], t[n]]` (for cubic scalar splines). */
  public roots(): number[] {
    if (this.vectorValued) {
      throw new RangeError('P2BSpline.roots: roots are only defined for scalar splines');
    }
    if (this.k !== 3) {
      throw new RangeError('P2BSpline.roots: works only for cubic (k=3) splines');
    }
    return p2CubicBSplineRoots(this.t, this.c as number[]);
  }

  /** Return the `{ t, c, k }` tuple (scalar splines only). */
  public toTck(): P2TckTuple {
    if (this.vectorValued) {
      throw new RangeError('P2BSpline.toTck: only defined for scalar splines');
    }
    return { t: [...this.t], c: [...(this.c as number[])], k: this.k };
  }
}
