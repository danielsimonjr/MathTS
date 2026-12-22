/**
 * Power-basis polynomial arithmetic, calculus, companion matrix, and
 * MATLAB-compatible convolution / deconvolution.
 *
 * Coefficient-order conventions:
 * - Power-series functions (`polysub`, `polydiv`, `polypow`, `polymulx`,
 *   `polytrim`, `polyline`, `polyint`, `polycompanion`) follow MathTS and
 *   `numpy.polynomial.polynomial` **ascending** power order:
 *   `c[0] + c[1]*x + ... + c[n]*x^n`.
 * - `polydiv` and `polyint` also accept `{ order: 'descending' }` for legacy
 *   `numpy.*` / MATLAB highest-power-first ordering.
 * - `conv` and `deconv` follow MATLAB conventions (descending polynomial order
 *   for `deconv`; `conv` is order-symmetric for `'full'` and uses MATLAB's
 *   `u`-sized `'same'` / `max(len(u) - len(v) + 1, 0)` `'valid'` slices).
 *
 * @packageDocumentation
 */

import { lstsq } from '@danielsimonjr/mathts-matrix';
import type { VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import {
  binaryVectorTransform,
  matrixResult,
  matrixVector,
  unaryVectorTransform,
  vectorResult,
  type OutputMatrix,
} from '../../shared/vector-transform.js';
import { assertAllocSize } from '../../shared/limits.js';
import { MAX_POLYNOMIAL_DEGREE } from './size-limits.js';
import {
  assertAllFinite,
  assertAllowedOptions,
  assertFiniteNumber,
  assertNumber,
  convolveReal,
  evalAscendingScalar,
  isPlainOptionsObject,
  parseOrder,
  readRealVector,
  trimAscending,
  type PolynomialOrder,
  type RealVectorInput,
} from './helpers.js';

/** Result of polynomial long division (`polydiv`). */
export interface PolyDivResult {
  /** Quotient coefficients (in the chosen power order). */
  quotient: number[];
  /** Remainder coefficients (in the chosen power order). */
  remainder: number[];
}

/** Options for {@link polydiv}. */
export interface PolyDivOptions {
  /** Coefficient ordering: `'ascending'` (default, `numpy.polynomial.polynomial`) or `'descending'` (`numpy.polydiv`). */
  order?: PolynomialOrder;
}

/** Options for {@link polyint}. */
export interface PolyIntOptions {
  /** Number of integrations (non-negative integer, default `1`). */
  m?: number;
  /** Integration constant(s): scalar or array of length at most `m` (default `[]`, zeros). */
  k?: number | readonly number[];
  /** Lower bound of integration (default `0`). */
  lbnd?: number;
  /** Scaling factor applied at each integration step (default `1`). */
  scl?: number;
  /** Axis along which to integrate a 2D array (`0` or `1`, default `0`). */
  axis?: 0 | 1;
  /** Coefficient ordering: `'ascending'` (default) or `'descending'`. */
  order?: PolynomialOrder;
}

/** Convolution / deconvolution shape parameter (MATLAB `conv` / `deconv`). */
export type ConvShape = 'full' | 'same' | 'valid';

/** Deconvolution method (MATLAB `deconv`). */
export type DeconvMethod = 'long-division' | 'least-squares';

/** Options for {@link deconv}. */
export interface DeconvOptions {
  /** Algorithm: `'long-division'` (default) or `'least-squares'` (MATLAB R2023b). */
  method?: DeconvMethod;
  /** Output shape for `'least-squares'`: `'full'` (default), `'same'`, or `'valid'`. */
  shape?: ConvShape;
  /** Non-negative Tikhonov regularization factor for `'least-squares'` (default `0`). */
  regularizationFactor?: number;
}

/** Result of {@link deconv}. */
export interface DeconvResult {
  /** Quotient / deconvolved vector. */
  quotient: number[];
  /** Remainder / residual vector (`u - conv(quotient, v, shape)`). */
  remainder: number[];
}

const POLYDIV_ALLOWED_OPTIONS = new Set(['order']);
const POLYINT_ALLOWED_OPTIONS = new Set(['m', 'k', 'lbnd', 'scl', 'axis', 'order']);
const DECONV_ALLOWED_OPTIONS = new Set(['method', 'shape', 'regularizationFactor']);

/**
 * Subtract two polynomials represented in **ascending** power order
 * (`c[0] + c[1]*x + ... + c[n]*x^n`), matching `numpy.polynomial.polynomial.polysub`.
 *
 * Trailing zero coefficients are trimmed, preserving `[0]` for the zero polynomial.
 *
 * @param a - Minuend polynomial coefficients (ascending power order)
 * @param b - Subtrahend polynomial coefficients (ascending power order)
 * @returns Difference polynomial `a - b` (ascending power order)
 *
 * @example
 * ```typescript
 * polysub([1, 2, 3], [1, 1]); // [0, 1, 3]
 * polysub([1, 2], [1, 2]); // [0]
 * ```
 */
export const polysub = /* @__PURE__ */ binaryVectorTransform(
  'polysub',
  (a: number[], b: number[]): number[] => {
    const len = Math.max(a.length, b.length);
    const result = new Array<number>(len);
    for (let i = 0; i < len; i++) {
      result[i] = (a[i] ?? 0) - (b[i] ?? 0);
    }
    return trimAscending(result);
  }
);

/**
 * Multiply a polynomial in **ascending** power order by `x`, matching
 * `numpy.polynomial.polynomial.polymulx`.
 *
 * Trailing zeros are trimmed first; the zero polynomial `[0]` stays `[0]`.
 *
 * @param c - Polynomial coefficients (ascending power order)
 * @returns Coefficients of `x * p(x)` (ascending power order)
 *
 * @example
 * ```typescript
 * polymulx([1, 2, 3]); // [0, 1, 2, 3]
 * polymulx([0]); // [0]
 * ```
 */
export const polymulx = /* @__PURE__ */ unaryVectorTransform(
  'polymulx',
  (c: number[]): number[] => {
    const trimmed = trimAscending(c);
    if (trimmed.length === 1 && trimmed[0] === 0) return [0];
    return [0, ...trimmed];
  }
);

/**
 * Return the **ascending** power-basis coefficients of the linear polynomial
 * `off + scl * x`, matching `numpy.polynomial.polynomial.polyline`.
 *
 * Returns `[off]` when `scl === 0`, otherwise `[off, scl]`.
 *
 * @param off - Constant term (y-intercept)
 * @param scl - Linear coefficient (slope)
 * @returns `[off]` if `scl === 0`, otherwise `[off, scl]`
 *
 * @example
 * ```typescript
 * polyline(3, 2); // [3, 2]
 * polyline(3, 0); // [3]
 * ```
 */
export function polyline(off: number, scl: number): number[] {
  const o = assertNumber('polyline', 'off', off);
  const s = assertNumber('polyline', 'scl', scl);
  return s === 0 ? [o] : [o, s];
}

/**
 * Remove small trailing (highest-degree) coefficients from an **ascending**
 * polynomial, matching `numpy.polynomial.polynomial.polytrim`.
 *
 * Strips trailing entries with `|c[i]| <= tol`, keeping at least `[0]` when
 * all entries are trimmed.
 *
 * @param c - Polynomial coefficients (ascending power order)
 * @param tol - Non-negative absolute tolerance (default `0`)
 * @returns Trimmed coefficient vector (ascending power order)
 *
 * @example
 * ```typescript
 * polytrim([1, 2, 0, 0]); // [1, 2]
 * polytrim([1, 2, 1e-12], 1e-9); // [1, 2]
 * polytrim([0.001, 0.002], 0.01); // [0]
 * ```
 */
export function polytrim(c: readonly number[] | Float64Array, tol?: number): number[];
export function polytrim(c: VectorMatrix, tol?: number): OutputMatrix;
export function polytrim(c: RealVectorInput, tol = 0): number[] | OutputMatrix {
  const t = assertFiniteNumber('polytrim', 'tol', tol);
  if (t < 0) {
    throw new RangeError('polytrim: tol must be non-negative');
  }
  const coeffs = readRealVector('polytrim', c);
  const out = trimAscending(coeffs, t);
  return matrixVector(c) ? vectorResult(c, out) : out;
}

/**
 * Divide polynomial `c1` by `c2`, returning `{ quotient, remainder }` such that
 * `c1 ≈ polyadd(polymul(quotient, c2), remainder)`.
 *
 * Uses **ascending** power order by default (`numpy.polynomial.polynomial.polydiv`).
 * Pass `{ order: 'descending' }` for legacy `numpy.polydiv` highest-power-first ordering.
 *
 * @param c1 - Dividend polynomial coefficients (ascending by default)
 * @param c2 - Divisor polynomial coefficients (ascending by default)
 * @param options - Optional `{ order?: 'ascending' | 'descending' }`
 * @returns `{ quotient, remainder }` trimmed with at least one coefficient each
 *
 * @example
 * ```typescript
 * polydiv([1, 2, 1], [1, 1]); // { quotient: [1, 1], remainder: [0] }
 * polydiv([1, 2], [1, 2, 3]); // { quotient: [0], remainder: [1, 2] }
 * ```
 */
export function polydiv(
  c1: RealVectorInput,
  c2: RealVectorInput,
  options?: PolyDivOptions
): PolyDivResult {
  let order: PolynomialOrder = 'ascending';
  if (options !== undefined) {
    if (!isPlainOptionsObject(options)) {
      throw new TypeError('polydiv: options must be an object');
    }
    assertAllowedOptions('polydiv', options, POLYDIV_ALLOWED_OPTIONS);
    order = parseOrder('polydiv', options.order, 'ascending');
  }
  const raw1 = readRealVector('polydiv', c1);
  const raw2 = readRealVector('polydiv', c2);
  const a = order === 'descending' ? trimAscending(raw1.slice().reverse()) : trimAscending(raw1);
  const b = order === 'descending' ? trimAscending(raw2.slice().reverse()) : trimAscending(raw2);

  if (b.length === 1 && b[0] === 0) {
    throw new RangeError('polydiv: division by zero polynomial');
  }

  let q: number[];
  let r: number[];
  if (a.length < b.length) {
    q = [0];
    r = a.slice();
  } else {
    const rem = a.slice();
    const qLen = a.length - b.length + 1;
    q = new Array<number>(qLen).fill(0);
    const lead = b[b.length - 1];
    for (let i = qLen - 1; i >= 0; i--) {
      const qi = rem[i + b.length - 1] / lead;
      q[i] = qi;
      for (let j = 0; j < b.length; j++) {
        rem[i + j] -= qi * b[j];
      }
    }
    q = trimAscending(q);
    r = trimAscending(rem.slice(0, b.length - 1));
  }

  if (order === 'descending') {
    return { quotient: q.reverse(), remainder: r.reverse() };
  }
  return { quotient: q, remainder: r };
}

/**
 * Raise a polynomial in **ascending** power order to a non-negative integer power,
 * matching `numpy.polynomial.polynomial.polypow`.
 *
 * Uses binary exponentiation. Throws `RangeError` if `pow < 0`, `pow > maxpower`,
 * or the resulting degree exceeds {@link MAX_POLYNOMIAL_DEGREE}.
 *
 * @param c - Base polynomial coefficients (ascending power order)
 * @param pow - Non-negative integer exponent
 * @param maxpower - Maximum allowed exponent (default `MAX_POLYNOMIAL_DEGREE`, 1000)
 * @returns Coefficients of `p(x)^pow` (ascending power order)
 *
 * @example
 * ```typescript
 * polypow([1, 1], 3); // [1, 3, 3, 1]
 * polypow([2, 3], 0); // [1]
 * ```
 */
export function polypow(
  c: readonly number[] | Float64Array,
  pow: number,
  maxpower?: number
): number[];
export function polypow(c: VectorMatrix, pow: number, maxpower?: number): OutputMatrix;
export function polypow(
  c: RealVectorInput,
  pow: number,
  maxpower = MAX_POLYNOMIAL_DEGREE
): number[] | OutputMatrix {
  if (typeof pow !== 'number' || !Number.isInteger(pow)) {
    throw new TypeError('polypow: pow must be a non-negative integer');
  }
  if (pow < 0) {
    throw new RangeError('polypow: pow must be a non-negative integer');
  }
  if (typeof maxpower !== 'number' || !Number.isInteger(maxpower)) {
    throw new TypeError('polypow: maxpower must be a non-negative integer');
  }
  if (maxpower < 0) {
    throw new RangeError('polypow: maxpower must be non-negative');
  }
  if (pow > maxpower) {
    throw new RangeError(`polypow: power ${pow} exceeds maxpower (${maxpower})`);
  }

  const coeffs = readRealVector('polypow', c);
  const base0 = trimAscending(coeffs);
  const deg = base0.length - 1;
  if (deg * pow > MAX_POLYNOMIAL_DEGREE) {
    throw new RangeError(
      `polypow: resulting degree ${deg * pow} exceeds maximum supported degree ${MAX_POLYNOMIAL_DEGREE}`
    );
  }

  let out: number[];
  if (pow === 0) {
    out = [1];
  } else if (pow === 1) {
    out = base0;
  } else if (base0.length === 1) {
    out = [Math.pow(base0[0], pow)];
  } else {
    let result: number[] = [1];
    let base: number[] = base0;
    let exp = pow;
    while (exp > 0) {
      if ((exp & 1) === 1) {
        result = trimAscending(convolveReal('polypow', result, base));
      }
      exp >>>= 1;
      if (exp > 0) {
        base = trimAscending(convolveReal('polypow', base, base));
      }
    }
    out = result;
  }

  return matrixVector(c) ? vectorResult(c, out) : out;
}

/** Integrate a single 1D ascending polynomial `m` times matching `numpy.polynomial.polynomial.polyint`. */
function integrate1DAscending(
  coeffs: readonly number[],
  m: number,
  kArr: readonly number[],
  lbnd: number,
  scl: number
): number[] {
  let cur = coeffs.length === 0 ? [0] : coeffs.slice();
  for (let step = 0; step < m; step++) {
    const next = new Array<number>(cur.length + 1);
    next[0] = 0;
    for (let i = 0; i < cur.length; i++) {
      next[i + 1] = cur[i] / (i + 1);
    }
    if (lbnd !== 0) {
      next[0] -= evalAscendingScalar(next, lbnd);
    }
    if (scl !== 1) {
      for (let i = 0; i < next.length; i++) {
        next[i] *= scl;
      }
    }
    next[0] += kArr[step];
    cur = next;
  }
  return cur;
}

/** Read a 2D numeric array (strict rectangular validation). */
function is2DRealArray(input: unknown): input is readonly (readonly number[])[] {
  return Array.isArray(input) && input.length > 0 && Array.isArray(input[0]);
}

function read2DRealArray(fn: string, input: readonly (readonly number[])[]): number[][] {
  const rows = input.length;
  const cols = input[0].length;
  const out: number[][] = new Array(rows);
  for (let i = 0; i < rows; i++) {
    const row = input[i];
    if (!Array.isArray(row) || row.length !== cols) {
      throw new TypeError(`${fn}: 2D coefficient array must be rectangular`);
    }
    const r = new Array<number>(cols);
    for (let j = 0; j < cols; j++) {
      const v: unknown = row[j];
      if (typeof v !== 'number') {
        throw new TypeError(`${fn}: expected numeric entry at [${i}][${j}]`);
      }
      r[j] = v;
    }
    out[i] = r;
  }
  return out;
}

/**
 * Integrate a polynomial `m` times from `lbnd`, multiplying by `scl` and adding
 * integration constant `k[i]` at each step, matching `numpy.polynomial.polynomial.polyint`.
 *
 * Uses **ascending** power order by default (`c[0] + c[1]*x + ...`). Pass an options
 * object `{ m?, k?, lbnd?, scl?, axis?, order? }` (including `order: 'descending'` for
 * legacy `numpy.polyint` / MATLAB `polyint`) or positional arguments `(c, m, k, lbnd, scl, axis)`.
 *
 * @param c - Polynomial coefficients (1D vector or 2D array along `axis`)
 * @param mOrOptions - Integration order `m` (default `1`) or options object
 * @param k - Integration constant(s), scalar or array of length `<= m` (default `[]`)
 * @param lbnd - Lower bound of integration (default `0`)
 * @param scl - Scaling factor per integration step (default `1`)
 * @param axis - Axis along which to integrate a 2D array (`0` or `1`, default `0`)
 * @returns Integrated polynomial coefficients
 *
 * @example
 * ```typescript
 * polyint([1, 2, 3]); // [0, 1, 1, 1]
 * polyint([1, 2, 3], 1, 5, 1, 2); // [-1, 2, 2, 2]
 * polyint([3, 2, 1], { order: 'descending', k: 5 }); // [1, 1, 1, 5]
 * ```
 */
export function polyint(
  c: readonly number[] | Float64Array,
  mOrOptions?: number | PolyIntOptions,
  k?: number | readonly number[],
  lbnd?: number,
  scl?: number,
  axis?: 0 | 1
): number[];
export function polyint(
  c: VectorMatrix,
  mOrOptions?: number | PolyIntOptions,
  k?: number | readonly number[],
  lbnd?: number,
  scl?: number,
  axis?: 0 | 1
): OutputMatrix;
export function polyint(
  c: readonly (readonly number[])[],
  mOrOptions?: number | PolyIntOptions,
  k?: number | readonly number[],
  lbnd?: number,
  scl?: number,
  axis?: 0 | 1
): number[][];
export function polyint(
  c: RealVectorInput | readonly (readonly number[])[],
  mOrOptions?: number | PolyIntOptions,
  k?: number | readonly number[],
  lbnd?: number,
  scl?: number,
  axis?: 0 | 1
): number[] | number[][] | OutputMatrix {
  let m = 1;
  let kInput: unknown = [];
  let lbndVal = 0;
  let sclVal = 1;
  let axisVal: 0 | 1 = 0;
  let order: PolynomialOrder = 'ascending';

  if (isPlainOptionsObject(mOrOptions)) {
    assertAllowedOptions('polyint', mOrOptions, POLYINT_ALLOWED_OPTIONS);
    if (mOrOptions.m !== undefined) {
      if (typeof mOrOptions.m !== 'number' || !Number.isInteger(mOrOptions.m)) {
        throw new TypeError('polyint: m must be a non-negative integer');
      }
      m = mOrOptions.m;
    }
    if (mOrOptions.k !== undefined) {
      kInput = mOrOptions.k;
    }
    if (mOrOptions.lbnd !== undefined) lbndVal = assertNumber('polyint', 'lbnd', mOrOptions.lbnd);
    if (mOrOptions.scl !== undefined) sclVal = assertNumber('polyint', 'scl', mOrOptions.scl);
    if (mOrOptions.axis !== undefined) {
      if (mOrOptions.axis !== 0 && mOrOptions.axis !== 1) {
        throw new RangeError('polyint: axis must be 0 or 1');
      }
      axisVal = mOrOptions.axis;
    }
    order = parseOrder('polyint', mOrOptions.order, 'ascending');
  } else {
    if (mOrOptions !== undefined) {
      if (typeof mOrOptions !== 'number' || !Number.isInteger(mOrOptions)) {
        throw new TypeError('polyint: m must be a non-negative integer');
      }
      m = mOrOptions;
    }
    if (k !== undefined) kInput = k;
    if (lbnd !== undefined) lbndVal = assertNumber('polyint', 'lbnd', lbnd);
    if (scl !== undefined) sclVal = assertNumber('polyint', 'scl', scl);
    if (axis !== undefined) {
      if (axis !== 0 && axis !== 1) {
        throw new RangeError('polyint: axis must be 0 or 1');
      }
      axisVal = axis;
    }
  }

  if (m < 0) {
    throw new RangeError('polyint: m must be a non-negative integer');
  }
  if (m > MAX_POLYNOMIAL_DEGREE) {
    throw new RangeError(
      `polyint: integration order ${m} exceeds maximum ${MAX_POLYNOMIAL_DEGREE}`
    );
  }

  // Normalize integration constants `k` to length `m` (padded on the right with zeros).
  let kList: number[];
  if (typeof kInput === 'number') {
    kList = m === 0 ? [] : [kInput];
  } else if (
    Array.isArray(kInput) ||
    (ArrayBuffer.isView(kInput) && !(kInput instanceof DataView))
  ) {
    kList = readRealVector('polyint', kInput);
  } else {
    throw new TypeError('polyint: k must be a number or numeric array');
  }
  if (kList.length > m) {
    throw new RangeError(`polyint: too many integration constants (${kList.length} > m=${m})`);
  }
  const kPadded = new Array<number>(m).fill(0);
  for (let i = 0; i < kList.length; i++) {
    kPadded[i] = kList[i];
  }

  if (!matrixVector(c) && is2DRealArray(c)) {
    const mat = read2DRealArray('polyint', c);
    const rows = mat.length;
    const cols = mat[0].length;
    if (axisVal === 0) {
      const integratedCols: number[][] = new Array(cols);
      for (let j = 0; j < cols; j++) {
        const col = new Array<number>(rows);
        for (let i = 0; i < rows; i++) col[i] = mat[i][j];
        const asc = order === 'descending' ? col.slice().reverse() : col;
        const res = integrate1DAscending(asc, m, kPadded, lbndVal, sclVal);
        integratedCols[j] = order === 'descending' ? res.reverse() : res;
      }
      const outRows = integratedCols[0]?.length ?? 0;
      return Array.from({ length: outRows }, (_, i) =>
        Array.from({ length: cols }, (_, j) => integratedCols[j][i])
      );
    }
    return mat.map((row) => {
      const asc = order === 'descending' ? row.slice().reverse() : row;
      const res = integrate1DAscending(asc, m, kPadded, lbndVal, sclVal);
      return order === 'descending' ? res.reverse() : res;
    });
  }

  if (axisVal !== 0) {
    throw new RangeError('polyint: axis out of bounds for 1D coefficient vector');
  }
  const coeffs = readRealVector('polyint', c);
  const asc = order === 'descending' ? coeffs.slice().reverse() : coeffs;
  const integrated = integrate1DAscending(asc, m, kPadded, lbndVal, sclVal);
  const out = order === 'descending' ? integrated.reverse() : integrated;
  return matrixVector(c) ? vectorResult(c, out) : out;
}

/**
 * Companion matrix of a polynomial in **ascending** power order
 * (`c[0] + c[1]*x + ... + c[n]*x^n`), matching `numpy.polynomial.polynomial.polycompanion`.
 *
 * Returns the `n × n` last-column Frobenius companion matrix with ones on the
 * subdiagonal and `-c[0..n-1] / c[n]` in the last column (after trimming trailing zeros).
 * Its eigenvalues equal the roots of the polynomial.
 *
 * Contrast with {@link companion}, which takes descending coefficients and returns
 * the first-row Frobenius form.
 *
 * @param c - Polynomial coefficients (ascending power order, degree >= 1)
 * @returns `n × n` companion matrix
 *
 * @example
 * ```typescript
 * polycompanion([1, 2, 3]); // [[0, -1/3], [1, -2/3]]
 * ```
 */
export function polycompanion(c: readonly number[] | Float64Array): number[][];
export function polycompanion(c: VectorMatrix): OutputMatrix;
export function polycompanion(c: RealVectorInput): number[][] | OutputMatrix {
  const raw = readRealVector('polycompanion', c);
  const trimmed = trimAscending(raw);
  const n = trimmed.length - 1;
  if (n < 1) {
    throw new RangeError('polycompanion: series must have degree at least 1');
  }
  const lead = trimmed[n];
  assertAllocSize('polycompanion', [n, n]);
  const C: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 1; i < n; i++) {
    C[i][i - 1] = 1;
  }
  for (let i = 0; i < n; i++) {
    const entry = -trimmed[i] / lead;
    C[i][n - 1] = entry === 0 ? 0 : entry;
  }
  return matrixVector(c) ? matrixResult(c, C, [n, n]) : C;
}

/**
 * 1D polynomial multiplication / discrete convolution following MATLAB `conv(u, v, shape)`.
 *
 * - `'full'` (default): full convolution of length `u.length + v.length - 1` (exact
 *   polynomial product in either ascending or descending order).
 * - `'same'`: central part of the convolution of the **same length as `u`**
 *   (starting at 0-based index `Math.floor(v.length / 2)`).
 * - `'valid'`: only elements computed without zero-padded edges, of length
 *   `Math.max(u.length - v.length + 1, 0)` (returns `[]` if `u.length < v.length`).
 *
 * @param u - First vector / polynomial coefficients
 * @param v - Second vector / polynomial coefficients
 * @param shape - `'full'` (default), `'same'`, or `'valid'`
 * @returns Convolved vector
 *
 * @example
 * ```typescript
 * conv([1, 2, 3], [1, 1]); // [1, 3, 5, 3]
 * conv([1, 2, 3, 4], [1, 1, 1], 'same'); // [3, 6, 9, 7]
 * conv([1, 2, 3, 4], [1, 1, 1], 'valid'); // [6, 9]
 * ```
 */
export function conv(
  u: readonly number[] | Float64Array,
  v: readonly number[] | Float64Array,
  shape?: ConvShape
): number[];
export function conv(u: VectorMatrix, v: RealVectorInput, shape?: ConvShape): OutputMatrix;
export function conv(
  u: readonly number[] | Float64Array,
  v: VectorMatrix,
  shape?: ConvShape
): OutputMatrix;
export function conv(
  u: RealVectorInput,
  v: RealVectorInput,
  shape: ConvShape = 'full'
): number[] | OutputMatrix {
  if (shape !== 'full' && shape !== 'same' && shape !== 'valid') {
    throw new TypeError(
      `conv: shape must be 'full', 'same', or 'valid' (got ${JSON.stringify(shape)})`
    );
  }
  const ua = readRealVector('conv', u);
  const va = readRealVector('conv', v);
  const out = convRaw(ua, va, shape);
  if (matrixVector(u)) return vectorResult(u, out);
  if (matrixVector(v)) return vectorResult(v, out);
  return out;
}

function convRaw(ua: readonly number[], va: readonly number[], shape: ConvShape): number[] {
  const nu = ua.length;
  const nv = va.length;
  if (nu === 0 || nv === 0) return [];
  const full = convolveReal('conv', ua, va);
  if (shape === 'full') return full;
  if (shape === 'same') {
    const start = Math.floor(nv / 2);
    return full.slice(start, start + nu);
  }
  // 'valid'
  if (nu < nv) return [];
  return full.slice(nv - 1, nu);
}

/**
 * Deconvolution and polynomial long division following MATLAB `deconv(u, v, options)`.
 *
 * - Default (`method: 'long-division'`): descending-order polynomial long division
 *   returning `{ quotient, remainder }` such that `u = conv(v, quotient) + remainder`.
 * - Least-squares (`method: 'least-squares'`, MATLAB R2023b): solves
 *   `min ||conv(q, v, shape) - u||_2^2 + regularizationFactor * ||q||_2^2`
 *   via column-pivoted QR least squares, returning `{ quotient, remainder }` with
 *   `remainder = u - conv(quotient, v, shape)`.
 *
 * @param u - Dividend / observed signal vector (descending order for polynomial division)
 * @param v - Divisor / kernel vector
 * @param options - Optional `{ method?, shape?, regularizationFactor? }`
 * @returns `{ quotient, remainder }`
 *
 * @example
 * ```typescript
 * deconv([1, 3, 2], [1, 1]); // { quotient: [1, 2], remainder: [0, 0, 0] }
 * deconv([3, 6, 9, 7], [1, 1, 1], { method: 'least-squares', shape: 'same' });
 * ```
 */
export function deconv(
  u: RealVectorInput,
  v: RealVectorInput,
  options?: DeconvOptions
): DeconvResult {
  let method: DeconvMethod = 'long-division';
  let shape: ConvShape = 'full';
  let reg = 0;

  if (options !== undefined) {
    if (!isPlainOptionsObject(options)) {
      throw new TypeError('deconv: options must be an object');
    }
    assertAllowedOptions('deconv', options, DECONV_ALLOWED_OPTIONS);
    if (options.method !== undefined) {
      if (options.method !== 'long-division' && options.method !== 'least-squares') {
        throw new TypeError(
          `deconv: method must be 'long-division' or 'least-squares' (got ${JSON.stringify(options.method)})`
        );
      }
      method = options.method;
    }
    if (options.shape !== undefined) {
      if (options.shape !== 'full' && options.shape !== 'same' && options.shape !== 'valid') {
        throw new TypeError(
          `deconv: shape must be 'full', 'same', or 'valid' (got ${JSON.stringify(options.shape)})`
        );
      }
      shape = options.shape;
    }
    if (options.regularizationFactor !== undefined) {
      reg = assertFiniteNumber('deconv', 'regularizationFactor', options.regularizationFactor);
      if (reg < 0) {
        throw new RangeError('deconv: regularizationFactor must be non-negative');
      }
    }
  }

  const ua = readRealVector('deconv', u);
  const va = readRealVector('deconv', v);
  const nu = ua.length;
  const nv = va.length;

  if (nv === 0) {
    throw new RangeError('deconv: divisor v must be non-empty');
  }

  if (method === 'long-division') {
    if (shape !== 'full') {
      throw new RangeError("deconv: shape other than 'full' requires method: 'least-squares'");
    }
    if (reg !== 0) {
      throw new RangeError("deconv: regularizationFactor requires method: 'least-squares'");
    }
    if (va[0] === 0) {
      throw new RangeError('deconv: leading element v[0] must be nonzero for long division');
    }
    if (nu < nv) {
      return { quotient: [0], remainder: ua.slice() };
    }
    const rem = ua.slice();
    const qLen = nu - nv + 1;
    const quotient = new Array<number>(qLen).fill(0);
    for (let i = 0; i < qLen; i++) {
      const c = rem[i] / va[0];
      quotient[i] = c;
      for (let j = 0; j < nv; j++) {
        rem[i + j] -= c * va[j];
      }
    }
    return { quotient, remainder: rem };
  }

  // Least-squares deconvolution: solve min ||T*q - u||_2^2 + reg * ||q||_2^2
  assertAllFinite('deconv', ua);
  assertAllFinite('deconv', va);
  if (nu === 0) {
    return { quotient: [], remainder: [] };
  }

  let nq: number;
  let offset: number;
  if (shape === 'full') {
    nq = nu - nv + 1;
    if (nq <= 0) {
      throw new RangeError("deconv: least-squares 'full' shape requires u.length >= v.length");
    }
    offset = 0;
  } else if (shape === 'same') {
    nq = nu;
    offset = Math.floor(nv / 2);
  } else {
    // 'valid': conv(q, v, 'valid') has length nq - nv + 1 = nu => nq = nu + nv - 1
    nq = nu + nv - 1;
    offset = nv - 1;
  }

  const totalRows = reg > 0 ? nu + nq : nu;
  assertAllocSize('deconv', [totalRows, nq]);
  const T: number[][] = Array.from({ length: totalRows }, () => new Array<number>(nq).fill(0));
  for (let i = 0; i < nu; i++) {
    for (let j = 0; j < nq; j++) {
      const k = i + offset - j;
      if (k >= 0 && k < nv) {
        T[i][j] = va[k];
      }
    }
  }
  const rhs = reg > 0 ? [...ua, ...new Array<number>(nq).fill(0)] : ua;
  if (reg > 0) {
    const sqrtReg = Math.sqrt(reg);
    for (let j = 0; j < nq; j++) {
      T[nu + j][j] = sqrtReg;
    }
  }

  const quotient = lstsq(T, rhs);
  const reconstructed = convRaw(quotient, va, shape);
  const remainder = new Array<number>(nu);
  for (let i = 0; i < nu; i++) {
    remainder[i] = ua[i] - (reconstructed[i] ?? 0);
  }
  return { quotient, remainder };
}
