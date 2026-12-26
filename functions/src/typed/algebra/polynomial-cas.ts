import { Complex, isComplex, mathTyped } from '@danielsimonjr/mathts-core';
import { euclidSnap } from '@danielsimonjr/mathts-arithmetic/internal';
import {
  numberVector,
  type ScientificVector,
  type VectorMatrix,
  vectorMatrixEntries,
} from '@danielsimonjr/mathts-matrix/internal';
import {
  binaryVectorTransform,
  matrixVector,
  unaryVectorTransform,
  vectorResult,
  type OutputMatrix,
} from '../../shared/vector-transform.js';
import {
  assertAllowedOptions,
  assertNumber,
  convolveReal,
  evalAscendingComplex,
  isPlainOptionsObject,
  makeComplex,
  parseOrder,
  readRealVector,
  trimAscending,
  type PolynomialOrder,
} from '../polynomial/helpers.js';
import {
  polyMulDispatch,
  polyDivModDispatch,
  resultantDispatch,
  discriminantDispatch,
  WASM_POLY_THRESHOLD,
} from '../../wasm/poly/wasm-bridge.js';
import {
  polyFromExpression,
  polyToDenseCoefficients,
  normalize as normalizePoly,
  polyToString as idealPolyToString,
  type Poly,
} from '../polynomial/ideal.js';
import {
  factorPolynomialUnivariate,
  cleanUnivariatePoly,
  factorMultivariateString,
} from '../factorization/index.js';
import { polyGcdZ } from '../factorization/integer-poly.js';
import { toSamples } from '@danielsimonjr/mathts-core/factory-substrate';
import { collapseIdenticalFactors } from './repeated-factors.js';
import { variables } from './expressions.js';
import {
  cancelRationalExpr,
  exactPartialFractions,
  togetherRationalExpr,
} from './exact-rational.js';

type f64 = number;

/**
 * Strip leading zero coefficients from the high end of a polynomial,
 * preserving at least one coefficient.
 */
function trimPoly(coeffs: number[]): number[] {
  let end = coeffs.length - 1;
  while (end > 0 && coeffs[end] === 0) end--;
  return coeffs.slice(0, end + 1);
}

/**
 * Polynomial long division: returns [quotient, remainder].
 * Both dividend and divisor are coefficient arrays (index = power).
 * Large inputs call `polyDivModDispatch`; polynomial division stays on JS per
 * `wasmPolicyAllows` (`functions/src/wasm/policy.ts`).
 */
function polyDivMod(a: number[], b: number[]): [number[], number[]] {
  const at = trimPoly(a);
  const bt = trimPoly(b);

  if (bt.length === 1 && bt[0] === 0) {
    throw new Error('Division by zero polynomial');
  }

  if (at.length < bt.length) {
    return [[], [...at]];
  }

  // WASM fast path for large inputs.
  if (at.length >= WASM_POLY_THRESHOLD) {
    const fa = new Float64Array(at);
    const fb = new Float64Array(bt);
    const { quotient, remainder } = polyDivModDispatch(fa, fb);
    return [trimPoly(Array.from(quotient)), trimPoly(Array.from(remainder))];
  }

  const remainder = [...at];
  const quotientLength = at.length - bt.length + 1;
  const quotient: number[] = new Array(quotientLength).fill(0);

  for (let i = quotientLength - 1; i >= 0; i--) {
    quotient[i] = remainder[i + bt.length - 1] / bt[bt.length - 1];
    for (let j = 0; j < bt.length; j++) {
      remainder[i + j] -= quotient[i] * bt[j];
    }
  }

  return [trimPoly(quotient), trimPoly(remainder.slice(0, bt.length - 1))];
}

/** Numeric GCD uses the Euclidean algorithm. A NaN or infinite input gives NaN, not a loop. */
function gcdNum(a: number, b: number): number {
  return euclidSnap(a, b, (x) => x);
}

/**
 * Compute determinant of a square matrix via Gaussian elimination with partial pivoting.
 */
function determinant(matrix: number[][]): f64 {
  const n = matrix.length;
  const m = matrix.map((row) => [...row]); // clone
  let det: f64 = 1;

  for (let col = 0; col < n; col++) {
    // Partial pivoting
    let maxRow = col;
    let maxVal = Math.abs(m[col][col]);
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(m[row][col]) > maxVal) {
        maxVal = Math.abs(m[row][col]);
        maxRow = row;
      }
    }

    if (maxVal < 1e-15) return 0;

    if (maxRow !== col) {
      [m[col], m[maxRow]] = [m[maxRow], m[col]];
      det *= -1;
    }

    det *= m[col][col];

    for (let row = col + 1; row < n; row++) {
      const factor = m[row][col] / m[col][col];
      for (let j = col; j < n; j++) {
        m[row][j] -= factor * m[col][j];
      }
    }
  }

  return det;
}

/** Options for {@link polyval}. */
export interface PolyValOptions {
  /** Coefficient ordering: `'ascending'` (default, MathTS / `numpy.polynomial.polynomial`) or `'descending'` (`numpy.polyval` / MATLAB). */
  order?: PolynomialOrder;
}

/** Options for {@link polyder}. */
export interface PolyDerOptions {
  /** Derivative order (non-negative integer, default `1`). */
  m?: number;
  /** Scaling factor applied on each differentiation step (default `1`). */
  scl?: number;
  /** Axis along which to differentiate a 2-D coefficient array (`0` or `1`, default `0`). */
  axis?: 0 | 1;
  /** Coefficient ordering: `'ascending'` (default) or `'descending'`. */
  order?: PolynomialOrder;
}

/** Options for the two-polynomial MATLAB form of {@link polyder}. */
export interface PolyDerBinaryOptions {
  /** When `true`, return the quotient derivative `{ numerator, denominator }` of `a / b`. */
  quotient?: boolean;
  /** Coefficient ordering: `'ascending'` (default) or `'descending'`. */
  order?: PolynomialOrder;
}

/** Quotient derivative result of `polyder(a, b, { quotient: true })`. */
export interface PolyDerQuotientResult {
  /** Numerator polynomial `a'*b - a*b'`. */
  numerator: number[];
  /** Denominator polynomial `b^2`. */
  denominator: number[];
}

const POLYVAL_ALLOWED_OPTIONS = new Set(['order']);
const POLYDER_ALLOWED_OPTIONS = new Set(['m', 'scl', 'axis', 'order']);
const POLYDER_BINARY_ALLOWED_OPTIONS = new Set(['quotient', 'order']);

/**
 * Evaluate a polynomial at a given point or array of points using Horner's method.
 *
 * Coefficients are ordered by **ascending** power by default: `coeffs[i]` is the
 * coefficient of `x^i` (matching `numpy.polynomial.polynomial.polyval`; e.g.,
 * `[1, 2, 3]` represents `1 + 2x + 3x^2`). Pass `{ order: 'descending' }` for
 * legacy `numpy.polyval` / MATLAB highest-power-first ordering.
 *
 * @param input - Coefficient vector (ascending power order by default)
 * @param x - Point (`number` or `Complex`) or array, nested array, typed array, or Matrix of points
 * @param options - Optional `{ order?: 'ascending' | 'descending' }`
 * @returns The polynomial value at `x`, or an array/Matrix of the same shape as `x`
 *
 * @example
 * ```typescript
 * polyval([1, 2, 3], 2); // 1 + 2*2 + 3*4 = 17
 * polyval([1, 0, -1], [0, 3]); // [1, -8]
 * polyval([3, 2, 1], 2, { order: 'descending' }); // 3*4 + 2*2 + 1 = 17
 * ```
 */
export function polyval(input: ScientificVector, x: f64, options?: PolyValOptions): f64;
export function polyval(input: ScientificVector, x: Complex, options?: PolyValOptions): Complex;
export function polyval(
  input: ScientificVector,
  x: readonly number[] | Float64Array,
  options?: PolyValOptions
): number[];
export function polyval(
  input: ScientificVector,
  x: unknown,
  options?: PolyValOptions
): f64 | Complex | number[] | unknown;
export function polyval(
  input: ScientificVector,
  x: unknown,
  options?: PolyValOptions
): f64 | Complex | number[] | unknown {
  let order: PolynomialOrder = 'ascending';
  if (options !== undefined) {
    if (!isPlainOptionsObject(options)) {
      throw new TypeError('polyval: options must be an object');
    }
    assertAllowedOptions('polyval', options, POLYVAL_ALLOWED_OPTIONS);
    order = parseOrder('polyval', options.order, 'ascending');
  }
  const rawCoeffs = readRealVector('polyval', input);
  const coeffs = order === 'descending' ? rawCoeffs.slice().reverse() : rawCoeffs;
  const evalPoint = (v: unknown): f64 | Complex | unknown => {
    if (typeof v === 'number') {
      if (coeffs.length === 0) return 0;
      let result: f64 = coeffs[coeffs.length - 1];
      for (let i = coeffs.length - 2; i >= 0; i--) {
        result = result * v + coeffs[i];
      }
      return result;
    }
    if (isComplex(v)) {
      if (coeffs.length === 0) return makeComplex(0, 0);
      const pairs = coeffs.map((re) => ({ re, im: 0 }));
      const ev = evalAscendingComplex(pairs, v.re, v.im);
      return makeComplex(ev.valRe, ev.valIm);
    }
    // Array, nested array, typed array and Matrix evaluation points are mapped element-wise and
    // keep their shape, as numpy.polynomial.polynomial.polyval does (#1599). A length-1 array
    // returns a length-1 array, not the scalar that numeric coercion used to give.
    if (Array.isArray(v) || (ArrayBuffer.isView(v) && !(v instanceof DataView))) {
      return Array.from(v as ArrayLike<unknown>, (item) => evalPoint(item));
    }
    const map = (v as { map?: unknown } | null)?.map;
    if (typeof map === 'function') {
      return (map as (this: unknown, fn: (item: unknown) => unknown) => unknown).call(v, (item) =>
        evalPoint(item)
      );
    }
    throw new TypeError('polyval: x must be a number, Complex, array, typed array, or Matrix');
  };
  return evalPoint(x);
}

/**
 * Add two polynomials represented as coefficient arrays in **ascending** power order
 * (`a[0] + a[1]*x + ...`), matching `numpy.polynomial.polynomial.polyadd`.
 *
 * Note: legacy `numpy.polyadd` uses descending order; MathTS `polyadd` uses ascending
 * order to stay consistent with `polyval`, `polymul`, `polysub`, and `polyder`.
 *
 * @param a - First polynomial coefficients (ascending power order)
 * @param b - Second polynomial coefficients (ascending power order)
 * @returns Sum polynomial coefficients (ascending power order)
 *
 * @example
 * ```typescript
 * polyadd([1, 2], [3, 4, 5]); // [4, 6, 5]
 * ```
 */
export const polyadd = /* @__PURE__ */ binaryVectorTransform('polyadd', addCoefficients);

function addCoefficients(a: number[], b: number[]): number[] {
  const len = Math.max(a.length, b.length);
  const result: number[] = new Array(len);
  for (let i = 0; i < len; i++) {
    result[i] = (a[i] ?? 0) + (b[i] ?? 0);
  }
  return trimPoly(result);
}

/**
 * Multiply two polynomials in **ascending** power order (`a[0] + a[1]*x + ...`),
 * matching `numpy.polynomial.polynomial.polymul`.
 *
 * Note: convolution is order-symmetric, so reversing both inputs reverses the output;
 * trailing zero trimming follows the ascending convention.
 *
 * Multiplies through `polyMulDispatch` (the shared `polyMulJS` kernel, or the
 * WASM kernel at or above `WASM_POLY_THRESHOLD` coefficients when the policy
 * allows), then strips high-end zeros with `trimPoly`.
 *
 * @param a - First polynomial coefficients (ascending power order)
 * @param b - Second polynomial coefficients (ascending power order)
 * @returns Product polynomial coefficients (ascending power order)
 *
 * @example
 * ```typescript
 * polymul([1, 1], [1, 1]); // [1, 2, 1] => (1+x)^2
 * ```
 */
export const polymul = /* @__PURE__ */ binaryVectorTransform(
  'polymul',
  (a: number[], b: number[]): number[] => {
    const af = toSamples('polymul', a, 'a');
    const bf = toSamples('polymul', b, 'b');
    if (af.length === 0 || bf.length === 0) return [0];
    // One path: polyMulDispatch applies the size threshold and the WASM policy itself
    // (JS `polyMulJS` below the threshold or when the policy has no band).
    return trimPoly(Array.from(polyMulDispatch(af, bf)));
  }
);

function differentiateAscending1D(coeffs: readonly number[], n = 1, scl = 1): number[] {
  if (typeof n !== 'number' || !Number.isInteger(n) || n < 0) {
    throw new RangeError('Derivative order must be a non-negative integer');
  }
  const scale = assertNumber('polyder', 'scl', scl);
  let result = [...coeffs];
  for (let k = 0; k < n; k++) {
    if (result.length <= 1) return [0];
    result = result.slice(1).map((c, i) => c * (i + 1) * scale);
  }
  return result;
}

function isVectorLike(value: unknown): boolean {
  return (
    matrixVector(value) ||
    Array.isArray(value) ||
    (ArrayBuffer.isView(value) && !(value instanceof DataView))
  );
}

function polyderValue(
  coeffs: unknown,
  second?: unknown,
  third?: unknown,
  fourth?: unknown
): number[] | number[][] | OutputMatrix | PolyDerQuotientResult {
  // MATLAB product / quotient derivative form: polyder(a, b, { quotient?, order? }?)
  if (second !== undefined && isVectorLike(second)) {
    let quotient = false;
    let order: PolynomialOrder = 'ascending';
    if (third !== undefined) {
      if (!isPlainOptionsObject(third)) {
        throw new TypeError(
          'polyder: third argument after two polynomials must be an options object'
        );
      }
      assertAllowedOptions('polyder', third, POLYDER_BINARY_ALLOWED_OPTIONS);
      if (third.quotient !== undefined) {
        if (typeof third.quotient !== 'boolean') {
          throw new TypeError('polyder: quotient option must be a boolean');
        }
        quotient = third.quotient;
      }
      order = parseOrder('polyder', third.order, 'ascending');
    }
    if (fourth !== undefined) {
      throw new TypeError('polyder: too many arguments for two-polynomial derivative');
    }
    const rawA = readRealVector('polyder', coeffs);
    const rawB = readRealVector('polyder', second);
    const a = order === 'descending' ? rawA.slice().reverse() : rawA;
    const b = order === 'descending' ? rawB.slice().reverse() : rawB;
    const da = differentiateAscending1D(a, 1, 1);
    const db = differentiateAscending1D(b, 1, 1);
    const daB = convolveReal('polyder', da, b);
    const aDb = convolveReal('polyder', a, db);
    const len = Math.max(daB.length, aDb.length);
    if (quotient) {
      const num = new Array<number>(len);
      for (let i = 0; i < len; i++) {
        num[i] = (daB[i] ?? 0) - (aDb[i] ?? 0);
      }
      const den = convolveReal('polyder', b, b);
      const tNum = trimAscending(num);
      const tDen = trimAscending(den);
      return order === 'descending'
        ? { numerator: tNum.reverse(), denominator: tDen.reverse() }
        : { numerator: tNum, denominator: tDen };
    }
    const prod = new Array<number>(len);
    for (let i = 0; i < len; i++) {
      prod[i] = (daB[i] ?? 0) + (aDb[i] ?? 0);
    }
    const trimmed = trimAscending(prod);
    const out = order === 'descending' ? trimmed.reverse() : trimmed;
    if (matrixVector(coeffs)) return vectorResult(coeffs, out);
    if (matrixVector(second)) return vectorResult(second, out);
    return out;
  }

  let m = 1;
  let scl = 1;
  let axis: 0 | 1 = 0;
  let order: PolynomialOrder = 'ascending';

  if (isPlainOptionsObject(second)) {
    if (third !== undefined || fourth !== undefined) {
      throw new TypeError('polyder: cannot pass extra positional arguments after options object');
    }
    assertAllowedOptions('polyder', second, POLYDER_ALLOWED_OPTIONS);
    if (second.m !== undefined) {
      if (typeof second.m !== 'number' || !Number.isInteger(second.m)) {
        throw new TypeError('Derivative order must be a non-negative integer');
      }
      m = second.m;
    }
    if (second.scl !== undefined) scl = assertNumber('polyder', 'scl', second.scl);
    if (second.axis !== undefined) {
      if (second.axis !== 0 && second.axis !== 1) {
        throw new RangeError('polyder: axis must be 0 or 1');
      }
      axis = second.axis;
    }
    order = parseOrder('polyder', second.order, 'ascending');
  } else {
    if (second !== undefined) {
      if (typeof second !== 'number') {
        throw new TypeError('Derivative order must be a non-negative integer');
      }
      m = second;
    }
    if (third !== undefined) scl = assertNumber('polyder', 'scl', third);
    if (fourth !== undefined) {
      if (fourth !== 0 && fourth !== 1) {
        throw new RangeError('polyder: axis must be 0 or 1');
      }
      axis = fourth;
    }
  }

  // 2D coefficient array along axis 0 or axis 1 (matching numpy.polynomial.polynomial.polyder).
  if (
    !matrixVector(coeffs) &&
    Array.isArray(coeffs) &&
    coeffs.length > 0 &&
    Array.isArray(coeffs[0])
  ) {
    const rows = coeffs.length;
    const firstRow = coeffs[0] as readonly unknown[];
    const cols = firstRow.length;
    const mat: number[][] = new Array(rows);
    for (let i = 0; i < rows; i++) {
      const row: unknown = coeffs[i];
      if (!Array.isArray(row) || row.length !== cols) {
        throw new TypeError('polyder: 2D coefficient array must be rectangular');
      }
      mat[i] = readRealVector('polyder', row);
    }
    if (axis === 0) {
      const dCols: number[][] = new Array(cols);
      for (let j = 0; j < cols; j++) {
        const col = new Array<number>(rows);
        for (let i = 0; i < rows; i++) col[i] = mat[i][j];
        const asc = order === 'descending' ? col.slice().reverse() : col;
        const der = differentiateAscending1D(asc, m, scl);
        dCols[j] = order === 'descending' ? der.reverse() : der;
      }
      const outRows = dCols[0]?.length ?? 0;
      return Array.from({ length: outRows }, (_, i) =>
        Array.from({ length: cols }, (_, j) => dCols[j][i])
      );
    }
    return mat.map((row) => {
      const asc = order === 'descending' ? row.slice().reverse() : row;
      const der = differentiateAscending1D(asc, m, scl);
      return order === 'descending' ? der.reverse() : der;
    });
  }

  if (axis !== 0) {
    throw new RangeError('polyder: axis out of bounds for 1D coefficient vector');
  }
  const vec = matrixVector(coeffs)
    ? (vectorMatrixEntries('polyder', coeffs) as number[])
    : readRealVector('polyder', coeffs);
  const asc = order === 'descending' ? vec.slice().reverse() : vec;
  const der = differentiateAscending1D(asc, m, scl);
  const out = order === 'descending' ? der.reverse() : der;
  return matrixVector(coeffs) ? vectorResult(coeffs, out) : out;
}

/**
 * Compute the `m`-th derivative of a polynomial in **ascending** power order
 * (`c[0] + c[1]*x + ...`), matching `numpy.polynomial.polynomial.polyder`.
 *
 * Also supports:
 * - Scaling factor `scl` applied at each differentiation step (`polyder(c, m, scl)`).
 * - 2-D coefficient arrays along `axis` (`0` or `1`).
 * - Options object `polyder(c, { m?, scl?, axis?, order? })`, including
 *   `order: 'descending'` for legacy `numpy.polyder` / MATLAB `polyder`.
 * - MATLAB product/quotient derivative forms: `polyder(a, b)` differentiates `a * b`,
 *   and `polyder(a, b, { quotient: true })` returns `{ numerator, denominator }` for `d/dx(a / b)`.
 *
 * @param coeffs - Polynomial coefficients (1-D vector or 2-D array; ascending power order by default)
 * @param mOrBOrOptions - Derivative order `m` (default `1`), second polynomial `b`, or options object
 * @param sclOrOptions - Scaling factor `scl` (default `1`) or binary options `{ quotient?, order? }`
 * @param axis - Axis for 2-D arrays (`0` or `1`, default `0`)
 * @returns Derivative polynomial coefficients (or `{ numerator, denominator }` for quotient form)
 *
 * @example
 * ```typescript
 * polyder([1, 2, 3]); // [2, 6] => derivative of 1+2x+3x^2
 * polyder([1, 2, 3, 4], 2, 3); // [54, 216]
 * polyder([1, 1], [2, 3]); // [5, 6] => d/dx((1+x)(2+3x))
 * ```
 */
export const polyder = /* @__PURE__ */ mathTyped('polyder', {
  any: polyderValue,
  'any, any': polyderValue,
  'any, any, any': polyderValue,
  'any, any, any, number': polyderValue,
}) as {
  (coeffs: readonly number[] | Float64Array, m?: number, scl?: number): number[];
  (coeffs: readonly number[] | Float64Array, options: PolyDerOptions): number[];
  (coeffs: VectorMatrix, m?: number, scl?: number): OutputMatrix;
  (coeffs: VectorMatrix, options: PolyDerOptions): OutputMatrix;
  (
    coeffs: readonly (readonly number[])[],
    mOrOptions?: number | PolyDerOptions,
    scl?: number,
    axis?: 0 | 1
  ): number[][];
  (
    a: readonly number[] | Float64Array,
    b: readonly number[] | Float64Array,
    options?: { quotient?: false; order?: PolynomialOrder }
  ): number[];
  (
    a: readonly number[] | Float64Array | VectorMatrix,
    b: readonly number[] | Float64Array | VectorMatrix,
    options: { quotient: true; order?: PolynomialOrder }
  ): PolyDerQuotientResult;
  (
    a: VectorMatrix,
    b: readonly number[] | Float64Array | VectorMatrix,
    options?: { quotient?: false; order?: PolynomialOrder }
  ): OutputMatrix;
  (
    a: readonly number[] | Float64Array,
    b: VectorMatrix,
    options?: { quotient?: false; order?: PolynomialOrder }
  ): OutputMatrix;
};

/**
 * Compute the GCD of two polynomials. The result is monic (leading coefficient = 1).
 *
 * When every coefficient of both inputs is a safe integer, the GCD is computed
 * exactly over ℤ[x] (primitive pseudo-remainder sequence in `bigint`) and then
 * made monic. Otherwise it runs the floating-point Euclidean algorithm.
 *
 * The exact path matters: floating-point Euclid cannot decide coprimality for
 * high-degree inputs. `xⁿ mod b` is dominated by `λⁿ·b(x)/(x−λ)` (λ the largest
 * root of `b`), so the first remainder is, to rounding, a scaled factor of `b`
 * and a spurious "GCD" comes back. For a degree-266 polynomial and a random
 * integer cubic that happened in 53 of 300 draws.
 *
 * @param a - First polynomial coefficients (index = power)
 * @param b - Second polynomial coefficients (index = power)
 * @returns GCD polynomial coefficients (monic); `[0]` when both inputs are zero
 *
 * Integer coefficients, and rational coefficients whose common denominator is at most 1e6
 * (checked to 1e-12 relative), are scaled to integers and solved exactly; other input
 * uses floating-point Euclid.
 *
 * @example
 * ```typescript
 * // GCD of x^2-1 and x-1 is x-1
 * polynomialGCD([-1, 0, 1], [-1, 1]); // [-1, 1]
 * ```
 */
export const polynomialGCD = /* @__PURE__ */ binaryVectorTransform(
  'polynomialGCD',
  gcdCoefficients
);

function gcdCoefficients(a: number[], b: number[]): number[] {
  if (a.every(Number.isSafeInteger) && b.every(Number.isSafeInteger)) {
    return integerPolynomialGCD(a, b);
  }

  // Rational coefficients with small denominators: scale each polynomial to
  // integers (the monic GCD is invariant under scaling either input) and take
  // the exact path. Only irrational / ill-conditioned input uses float Euclid.
  const sa = scaleToSafeIntegers(a);
  const sb = sa === null ? null : scaleToSafeIntegers(b);
  if (sa !== null && sb !== null) {
    return integerPolynomialGCD(sa, sb);
  }

  let r0 = trimPoly([...a]);
  let r1 = trimPoly([...b]);

  while (r1.length > 1 || r1[0] !== 0) {
    const [, remainder] = polyDivMod(r0, r1);
    r0 = r1;
    r1 = remainder.length === 0 ? [0] : remainder;
  }

  // Make monic
  const leading = r0[r0.length - 1];
  if (leading !== 0 && leading !== 1) {
    return r0.map((c) => c / leading);
  }
  return r0;
}

/** Largest denominator accepted for a coefficient, and for the common denominator of a polynomial. */
const MAX_RATIONAL_DENOMINATOR = 1_000_000;

/**
 * Denominator `q` (1 ≤ q ≤ {@link MAX_RATIONAL_DENOMINATOR}) of the first continued-fraction
 * convergent `p/q` with `|x − p/q| ≤ 1e-12·|x|`, or `null` when none exists
 * (irrational-looking or non-finite input).
 */
function rationalDenominator(x: number): number | null {
  if (!Number.isFinite(x)) return null;
  if (Number.isInteger(x)) return 1;
  const tol = 1e-12 * Math.abs(x);
  const ax = Math.abs(x);
  let h0 = 1;
  let k0 = 0;
  let h1 = Math.floor(ax);
  let k1 = 1;
  let rem = ax - h1;
  for (let it = 0; it < 40; it++) {
    if (Math.abs(ax - h1 / k1) <= tol) return k1;
    if (rem === 0) return null;
    const inv = 1 / rem;
    const t = Math.floor(inv);
    rem = inv - t;
    const h2 = t * h1 + h0;
    const k2 = t * k1 + k0;
    if (k2 > MAX_RATIONAL_DENOMINATOR) return null;
    h0 = h1;
    k0 = k1;
    h1 = h2;
    k1 = k2;
  }
  return null;
}

function gcdSmall(x: number, y: number): number {
  while (y !== 0) [x, y] = [y, x % y];
  return x;
}

/**
 * The lcm of the denominators of the coefficients, or `null` when a coefficient is not a rational
 * with a small denominator or the lcm passes {@link MAX_RATIONAL_DENOMINATOR}.
 */
function commonDenominator(coeffs: number[]): number | null {
  let L = 1;
  for (const c of coeffs) {
    const q = rationalDenominator(c);
    if (q === null) return null;
    L = (L / gcdSmall(L, q)) * q;
    if (L > MAX_RATIONAL_DENOMINATOR) return null;
  }
  return L;
}

/**
 * Scale a coefficient array by the lcm of its coefficients' denominators so that every entry is a
 * safe integer. Returns `null` unless every coefficient is a rational with a small denominator
 * and the common denominator stays within {@link MAX_RATIONAL_DENOMINATOR}.
 */
export function scaleToSafeIntegers(coeffs: number[]): number[] | null {
  const L = commonDenominator(coeffs);
  if (L === null) return null;
  // The convergent test above is relative, so a large non-integer (|c| ≳ 1e12) can pass as
  // "integer"; require the scaled values to sit on integers in absolute terms too, otherwise
  // rounding would silently change a coefficient.
  const out = new Array<number>(coeffs.length);
  for (let i = 0; i < coeffs.length; i++) {
    const scaled = coeffs[i] * L;
    const r = Math.round(scaled);
    if (Math.abs(scaled - r) > 1e-9 || !Number.isSafeInteger(r)) return null;
    out[i] = r;
  }
  return out;
}

/** Exact monic GCD of two integer-coefficient polynomials. */
function integerPolynomialGCD(a: number[], b: number[]): number[] {
  const g = polyGcdZ(a.map(BigInt), b.map(BigInt));
  if (g.length === 0) return [0];
  const lead = Number(g[g.length - 1]);
  // Each coefficient is the correctly rounded quotient of two exact integers.
  return g.map((c) => Number(c) / lead);
}

/**
 * Compute the LCM of two polynomials: LCM(a, b) = (a * b) / GCD(a, b).
 *
 * @param a - First polynomial coefficients
 * @param b - Second polynomial coefficients
 * @returns LCM polynomial coefficients
 */
export const polynomialLCM = /* @__PURE__ */ binaryVectorTransform(
  'polynomialLCM',
  lcmCoefficients
);

function lcmCoefficients(a: number[], b: number[]): number[] {
  const gcd = polynomialGCD(a, b);
  const [quotient] = polyDivMod(polymul(a, b), gcd);
  // Make monic
  const leading = quotient[quotient.length - 1];
  if (leading !== 0 && leading !== 1) {
    return quotient.map((c) => c / leading);
  }
  return quotient;
}

/** Validate both operands before selecting the quotient or remainder. */
function divisionTransform(name: string, part: 0 | 1) {
  return binaryVectorTransform(name, (a: number[], b: number[]) => {
    const result = polyDivMod(numberVector(name, a), numberVector(name, b))[part];
    return result.length === 0 ? [0] : result;
  });
}

/**
 * Compute the quotient of polynomial division a / b.
 *
 * @param a - Dividend polynomial coefficients
 * @param b - Divisor polynomial coefficients
 * @returns Quotient polynomial coefficients
 *
 * @example
 * ```typescript
 * // (x^2 - 1) / (x - 1) = x + 1
 * polynomialQuotient([-1, 0, 1], [-1, 1]); // [1, 1]
 * ```
 */
export const polynomialQuotient = /* @__PURE__ */ divisionTransform('polynomialQuotient', 0);

/**
 * Compute the remainder of polynomial division a / b.
 *
 * @param a - Dividend polynomial coefficients
 * @param b - Divisor polynomial coefficients
 * @returns Remainder polynomial coefficients
 */
export const polynomialRemainder = /* @__PURE__ */ divisionTransform('polynomialRemainder', 1);

/**
 * Return the degree of a polynomial.
 *
 * @param coeffs - Polynomial coefficients (index = power)
 * @returns Degree (highest power with non-zero coefficient)
 *
 * @example
 * ```typescript
 * degree([1, 2, 3]); // 2
 * degree([5]); // 0
 * degree([0]); // 0
 * ```
 */
export function degree(coeffs: ScientificVector): number {
  const trimmed = trimPoly(numberVector('degree', coeffs));
  if (trimmed.length === 1 && trimmed[0] === 0) return 0;
  return trimmed.length - 1;
}

/**
 * Extract the coefficient list of a polynomial, trimming leading zeros.
 *
 * @param coeffs - Polynomial coefficients (index = power)
 * @returns Trimmed coefficient array
 */
export const coefficientList = /* @__PURE__ */ unaryVectorTransform(
  'coefficientList',
  (coeffs: number[]) => trimPoly(numberVector('coefficientList', coeffs))
);

/**
 * Compute the discriminant of a polynomial.
 *
 * For quadratic ax^2 + bx + c: discriminant = b^2 - 4ac
 * For cubic ax^3 + bx^2 + cx + d: discriminant = 18abcd - 4b^3d + b^2c^2 - 4ac^3 - 27a^2d^2
 *
 * @param coeffs - Polynomial coefficients (index = power)
 * @returns Discriminant value
 */
export function discriminant(coeffs: ScientificVector): f64 {
  const t = trimPoly(numberVector('discriminant', coeffs));
  const deg = t.length - 1;

  if (deg < 1) {
    throw new Error('Discriminant requires polynomial of degree >= 1');
  }

  // WASM fast path for large inputs.
  if (t.length >= WASM_POLY_THRESHOLD) {
    return discriminantDispatch(new Float64Array(t));
  }

  if (deg === 1) {
    return 1; // Linear polynomials: discriminant is 1 (always one root)
  }
  if (deg === 2) {
    const [c, b, a] = [t[0], t[1], t[2]];
    return b * b - 4 * a * c;
  }
  if (deg === 3) {
    const [d, c, b, a] = [t[0], t[1], t[2], t[3]];
    return (
      18 * a * b * c * d -
      4 * b * b * b * d +
      b * b * c * c -
      4 * a * c * c * c -
      27 * a * a * d * d
    );
  }
  // For degree >= 4, compute via resultant of f and f'
  // disc(f) = (-1)^(n(n-1)/2) * (1/a_n) * resultant(f, f')
  const fp = polyder(t);
  const res = resultant(t, fp);
  const an = t[t.length - 1];
  const sign = ((deg * (deg - 1)) / 2) % 2 === 0 ? 1 : -1;
  return (sign * res) / an;
}

/**
 * Compute the resultant of two polynomials.
 * The resultant is the determinant of the Sylvester matrix.
 *
 * @param p - First polynomial coefficients (index = power)
 * @param q - Second polynomial coefficients (index = power)
 * @returns Resultant value
 */
export function resultant(p: ScientificVector, q: ScientificVector): f64 {
  const pt = trimPoly(numberVector('resultant', p));
  const qt = trimPoly(numberVector('resultant', q));
  const m = pt.length - 1;
  const n = qt.length - 1;

  if (m === 0 && n === 0) return 1;
  if (m === 0) return Math.pow(pt[0], n);
  if (n === 0) return Math.pow(qt[0], m);

  // WASM fast path for large inputs.
  if (pt.length >= WASM_POLY_THRESHOLD || qt.length >= WASM_POLY_THRESHOLD) {
    return resultantDispatch(new Float64Array(pt), new Float64Array(qt));
  }

  // Build Sylvester matrix (n+m) x (n+m)
  const size = m + n;
  const matrix: number[][] = Array.from({ length: size }, () => new Array(size).fill(0));

  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= m; j++) {
      matrix[i][i + j] = pt[m - j];
    }
  }

  for (let i = 0; i < m; i++) {
    for (let j = 0; j <= n; j++) {
      matrix[n + i][i + j] = qt[n - j];
    }
  }

  return determinant(matrix);
}

// =============================================================================
// Univariate polynomial/rational CAS engine (Phase 8 Task 6)
// =============================================================================
//
// `expand`/`factor`/`together`/`apart` below were originally flat regex
// patterns (multi-variable distribution, integer-GCD factoring, numeric-only
// fractions) — real transforms for a few narrow shapes, pass-through
// otherwise. For the univariate case — a polynomial or rational function in
// exactly one variable — each of these four now routes through EXACT
// polynomial arithmetic first: `polyFromExpression`/`polyToString` (from
// `polynomial/ideal.ts`) parse/format the polynomial, and the dense
// coefficient-array helpers above (`polynomialQuotient`, `polynomialRemainder`,
// `polyder`, `degree`) drive division and root-finding. When the univariate
// path cannot handle the input (more than one variable, non-integer
// coefficients, a function call, a denominator that doesn't factor into
// distinct rational linear factors, a repeated root, ...) it throws and the
// caller falls back to the legacy implementation, so the pre-existing
// (multivariate / purely-numeric) behavior is unchanged.

/** True when `c` is within floating-point noise of an integer. */
function isNearInt(c: number): boolean {
  return Math.abs(c - Math.round(c)) < 1e-7;
}

/** Convert a single-variable `Poly` (from `polynomial/ideal.ts`) to a dense,
 *  ascending coefficient array (index = power) — this file's `number[]`
 *  polynomial convention. */
function polyToDense(p: Poly): number[] {
  return trimPoly(polyToDenseCoefficients(p));
}

/** Convert a dense ascending coefficient array back to a single-variable `Poly`. */
function denseToPoly(coeffs: number[]): Poly {
  return coeffs
    .map((coeff, i) => ({ coeff, powers: [i] }))
    .filter((t) => Math.abs(t.coeff) > 1e-10);
}

/** Positive divisors of `round(|n|)` (always includes 1). */
function divisorsOf(n: number): number[] {
  const m = Math.abs(Math.round(n)) || 1;
  const low: number[] = [];
  const high: number[] = [];
  for (let i = 1; i <= Math.sqrt(m); i++) {
    if (m % i !== 0) continue;
    low.push(i);
    if (i !== m / i) high.push(m / i);
  }
  // Preserve ascending candidate order and avoid repeating a square root.
  return low.concat(high.reverse());
}

/** A rational number `n/d`, always stored reduced with `d > 0`. */
interface Rat {
  n: number;
  d: number;
}

function ratReduce(r: Rat): Rat {
  let { n, d } = r;
  if (d < 0) {
    n = -n;
    d = -d;
  }
  const g = gcdNum(Math.abs(n), Math.abs(d)) || 1;
  return { n: n / g, d: d / g };
}

/** Evaluate an integer-coefficient dense polynomial at a rational point, exactly (Horner). */
function ratPolyval(coeffs: number[], r: Rat): Rat {
  let acc: Rat = { n: 0, d: 1 };
  for (let i = coeffs.length - 1; i >= 0; i--) {
    acc = ratReduce({
      n: acc.n * r.n + coeffs[i] * acc.d * r.d,
      d: acc.d * r.d,
    });
  }
  return acc;
}

/**
 * Divide by d*x - n in Z[x]. A reduced rational root implies an integral
 * quotient by Gauss's lemma. Reject a nonzero remainder at any scale.
 */
function exactLinearQuotient(poly: number[], root: Rat): number[] | null {
  const n = BigInt(root.n);
  const d = BigInt(root.d);
  const out: number[] = [];
  let next = 0n;
  for (let i = poly.length - 1; i > 0; i--) {
    const value = BigInt(poly[i]) + n * next;
    if (value % d !== 0n) return null;
    next = value / d;
    if (!Number.isSafeInteger(Number(next))) return null;
    out.push(Number(next));
  }
  return BigInt(poly[0]) + n * next === 0n ? out.reverse() : null;
}

interface RationalRootResult {
  /** Rational roots found (with multiplicity — a repeated root appears twice). */
  roots: Rat[];
  /** What remains after dividing out every found linear factor. */
  remainder: number[];
  /** True if any root was found more than once (a repeated/multiple root). */
  repeated: boolean;
}

/**
 * Find every rational root of an integer-coefficient univariate polynomial
 * (rational-root theorem), dividing each one out of `poly` as it's found.
 *
 * @param poly - Dense ascending integer coefficients
 * @returns The roots found (in discovery order), the leftover polynomial,
 *   and whether any root repeated — `factor`/`apart` treat a repeated root
 *   as out of scope (they don't express it as a power / higher-order pole).
 */
function findRationalLinearFactors(poly: number[]): RationalRootResult {
  let cur = trimPoly(poly.map((c) => Math.round(c)));
  const roots: Rat[] = [];
  let repeated = false;
  const hasRoot = (r: Rat): boolean => roots.some((x) => x.n === r.n && x.d === r.d);

  for (;;) {
    const deg = cur.length - 1;
    if (deg < 1) break;

    if (cur[0] === 0) {
      const r: Rat = { n: 0, d: 1 };
      if (hasRoot(r)) repeated = true;
      roots.push(r);
      cur = trimPoly(cur.slice(1));
      continue;
    }

    if (!cur.every(Number.isSafeInteger)) break;
    const ps = divisorsOf(cur[0]);
    const qs = divisorsOf(cur[cur.length - 1]);

    let found: Rat | null = null;
    let quotient: number[] | null = null;
    outer: for (const q of qs) {
      for (const pAbs of ps) {
        for (const sign of [1, -1]) {
          const candidate = ratReduce({ n: sign * pAbs, d: q });
          quotient = exactLinearQuotient(cur, candidate);
          if (quotient) {
            found = candidate;
            break outer;
          }
        }
      }
    }

    if (!found || !quotient) break;
    if (hasRoot(found)) repeated = true;
    roots.push(found);
    cur = trimPoly(quotient);
  }

  return { roots, remainder: cur, repeated };
}

/** Format a rational root as a linear factor: `(x - 1)`, `(2*x + 1)`, `(x)`, ... */
function formatLinearFactor(r: Rat, varName: string): string {
  const base = r.d === 1 ? varName : `${r.d}*${varName}`;
  if (r.n === 0) return `(${base})`;
  return r.n > 0 ? `(${base} - ${r.n})` : `(${base} + ${-r.n})`;
}

/** Format a single partial-fraction term `A/(x - r)` for a simple pole. */
function formatPartialTerm(a: Rat, root: Rat, varName: string): string {
  const rootExpr =
    root.d === 1
      ? root.n === 0
        ? varName
        : root.n > 0
          ? `${varName} - ${root.n}`
          : `${varName} + ${-root.n}`
      : `${varName} - ${root.n}/${root.d}`;
  const denomExpr = a.d === 1 ? `(${rootExpr})` : `(${a.d}*(${rootExpr}))`;
  if (a.n === 1) return `1/${denomExpr}`;
  if (a.n === -1) return `-1/${denomExpr}`;
  return `${a.n}/${denomExpr}`;
}

/**
 * Split an expression into its top-level additive terms (respecting
 * parenthesis depth), each retaining its leading sign.
 *
 * @example splitTopLevelSum('1/x+1/(x+1)') // ['1/x', '+1/(x+1)']
 */
function splitTopLevelSum(expr: string): string[] {
  const s = expr.replace(/\s+/g, '');
  const terms: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '(') depth++;
    else if (c === ')') depth--;
    else if (depth === 0 && (c === '+' || c === '-') && i > start) {
      const prev = s[i - 1];
      if (!/[*/^(+-]/.test(prev)) {
        terms.push(s.slice(start, i));
        start = i;
      }
    }
  }
  terms.push(s.slice(start));
  return terms.filter((t) => t !== '');
}

/**
 * Split a single additive term into its multiplicative numerator/denominator
 * factors (respecting parenthesis depth):
 * `1/(x+1)` → `{ nums: ['1'], dens: ['(x+1)'] }`.
 */
function splitProductChain(term: string): { nums: string[]; dens: string[] } {
  const nums: string[] = [];
  const dens: string[] = [];
  let depth = 0;
  let start = 0;
  let op: '*' | '/' = '*';
  for (let i = 0; i <= term.length; i++) {
    const c = term[i];
    if (c === '(') depth++;
    else if (c === ')') depth--;
    if (depth === 0 && (c === '*' || c === '/' || i === term.length)) {
      const piece = term.slice(start, i).trim();
      if (piece !== '') (op === '*' ? nums : dens).push(piece);
      if (i < term.length) op = c as '*' | '/';
      start = i + 1;
    }
  }
  return { nums, dens };
}

/** Build a monomial string from an exponent vector: `[2,1]` over `['x','y']` → `'x^2*y'`. */
function monomialString(powers: number[], vars: string[]): string {
  return powers
    .map((e, i) => (e === 0 ? '' : e === 1 ? vars[i] : `${vars[i]}^${e}`))
    .filter(Boolean)
    .join('*');
}

/** Integer square root if `n` is a perfect square, else null. */
function perfectIntSqrt(n: number): number | null {
  if (n < 0) return null;
  const r = Math.round(Math.sqrt(n));
  return r * r === n ? r : null;
}

/**
 * Recognize a MONOMIAL difference of squares `c1·M1 − c2·M2` (both coefficients
 * perfect squares, both monomials all-even-exponent) and return the two factor
 * strings `(A − B)` and `(A + B)` with `A² = c1·M1`, `B² = c2·M2`; null when the
 * pattern doesn't hold. Handles e.g. `x²−y²`, `4x²−9y²`, `x⁴−y²`.
 */
function tryMonomialDiffOfSquares(poly: Poly, vars: string[]): [string, string] | null {
  if (poly.length !== 2) return null;
  const [t1, t2] = poly;
  if (Math.sign(t1.coeff) === Math.sign(t2.coeff)) return null;
  const pos = t1.coeff > 0 ? t1 : t2;
  const neg = t1.coeff > 0 ? t2 : t1;
  const cp = perfectIntSqrt(Math.round(pos.coeff));
  const cn = perfectIntSqrt(Math.round(-neg.coeff));
  if (cp === null || cn === null) return null;
  if (!pos.powers.every((e) => e % 2 === 0) || !neg.powers.every((e) => e % 2 === 0)) return null;
  const half = (t: { powers: number[] }): number[] => t.powers.map((e) => e / 2);
  const term = (c: number, powers: number[]): string => {
    const mon = monomialString(powers, vars);
    if (!mon) return String(c);
    return c === 1 ? mon : `${c}*${mon}`;
  };
  const A = term(cp, half(pos));
  const B = term(cn, half(neg));
  return [`(${A} - ${B})`, `(${A} + ${B})`];
}

/**
 * Fast path for MULTIVARIATE factorization: pull out the integer content and
 * the common monomial factor, then recognize a monomial difference of squares
 * in the cofactor (`x²·y + x·y² → x*y*(x + y)`, `4x²−9y² → (2*x − 3*y)*(2*x + 3*y)`).
 * Returns null when nothing beyond integer content alone is found, so the caller
 * falls back to the complete Kronecker engine or the legacy integer-GCD path.
 *
 * Returns `{ text, count }` on success: `text` is the rendered factorization and
 * `count` is the number of irreducible POLYNOMIAL factors it expresses (integer
 * content is not counted) — one per unit of the common monomial's exponents,
 * plus two for a difference-of-squares split or one for the raw (possibly
 * reducible) cofactor. `factor()` compares `count` against the complete Kronecker
 * factor count to decide whether this fast path left a reducible cofactor whole
 * (and should be superseded by the full factorization).
 */
function factorMultivariate(expr: string, vars: string[]): { text: string; count: number } | null {
  let poly: Poly;
  try {
    poly = polyFromExpression(expr, vars);
  } catch {
    return null;
  }
  if (poly.length < 2 || !poly.every((t) => isNearInt(t.coeff))) return null;

  // Integer content (GCD of all coefficients).
  let content = 0;
  for (const t of poly) content = gcdNum(content, Math.abs(Math.round(t.coeff)));
  if (content === 0) return null;

  // Common monomial factor: min exponent of each variable across all terms.
  const nVars = vars.length;
  const monPow = new Array<number>(nVars).fill(Infinity);
  for (const t of poly)
    for (let i = 0; i < nVars; i++) monPow[i] = Math.min(monPow[i], t.powers[i]);
  const hasMonomial = monPow.some((e) => e > 0);

  // Cofactor = poly / (content · monomial).
  const cofactor: Poly = normalizePoly(
    poly.map((t) => ({
      coeff: Math.round(t.coeff) / content,
      powers: t.powers.map((e, i) => e - monPow[i]),
    }))
  );
  const dsq = tryMonomialDiffOfSquares(cofactor, vars);

  // Nothing beyond integer content — defer to the legacy path.
  if (!hasMonomial && !dsq) return null;

  const parts: string[] = [];
  if (content > 1) parts.push(String(content));
  if (hasMonomial) parts.push(monomialString(monPow, vars));
  if (dsq) parts.push(dsq[0], dsq[1]);
  else parts.push(`(${idealPolyToString(cofactor, vars)})`);

  const monomialFactors = monPow.reduce((acc, e) => acc + e, 0);
  const count = monomialFactors + (dsq ? 2 : 1);
  return { text: parts.join('*'), count };
}

/** Replace each `-` and the whitespace around it with ` + -`. */
function replaceSpacedMinus(text: string): string {
  let out = '';
  let cursor = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] !== '-') continue;
    let left = i;
    while (left > cursor && /\s/.test(text[left - 1]!)) left--;
    let right = i + 1;
    while (right < text.length && /\s/.test(text[right]!)) right++;
    out += text.slice(cursor, left) + ' + -';
    cursor = right;
    i = right - 1;
  }
  return out + text.slice(cursor);
}

/** Split on `+`, dropping the whitespace that touches each plus. */
function splitOnPlus(text: string): string[] {
  const parts: string[] = [];
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] !== '+') continue;
    let left = i;
    while (left > start && /\s/.test(text[left - 1]!)) left--;
    let right = i + 1;
    while (right < text.length && /\s/.test(text[right]!)) right++;
    parts.push(text.slice(start, left));
    start = right;
    i = right - 1;
  }
  parts.push(text.slice(start));
  return parts;
}

/**
 * Factor an expression string.
 *
 * **Univariate polynomials** (a single variable, integer coefficients,
 * degree ≥ 2) are factored **completely over ℤ/ℚ** into irreducible factors
 * with multiplicity. Rational linear roots are extracted first (rational-root
 * theorem); any higher-degree remainder — and any polynomial with no rational
 * root — is routed through the Zassenhaus engine
 * ({@link factorPolynomialUnivariate}): `factor('x^2-1')` → `'(x - 1)*(x + 1)'`,
 * `factor('x^4-1')` → `'(x - 1)*(x + 1)*(x^2 + 1)'`,
 * `factor('x^4+3*x^2+2')` → `'(x^2 + 1)*(x^2 + 2)'`. Polynomials irreducible
 * over ℚ (`x^4 + 1`, `x^2 + x + 1`) are returned unchanged.
 *
 * **Multivariate polynomials** (`n ≥ 2` variables, integer coefficients) are
 * factored **completely over ℤ/ℚ** into irreducible factors. A fast path (see
 * {@link factorMultivariate}) handles the common cases byte-for-byte — integer
 * content, common-monomial extraction, monomial difference-of-squares
 * (`x^2*y + x*y^2 → 'x*y*(x + y)'`, `4*x^2 - 9*y^2 → '(2*x - 3*y)*(2*x + 3*y)'`).
 * Anything the fast path leaves whole or only partially factored is routed
 * through the Kronecker-substitution engine ({@link factorMultivariateString}),
 * which reduces to the univariate ℤ engine and recombines by exact division
 * (`x^2 + 3*x*y + 4*x + 2*y^2 + 5*y + 3 → (x + y + 1)*(x + 2*y + 3)`). The
 * engine declines (and the caller keeps the fast-path/legacy output) beyond a
 * substituted-degree cap; irreducible multivariate polynomials (`x^2 + y^2`) are
 * returned unchanged. Wang/EEZ is a future performance upgrade, not a
 * capability gap. Because the engine confirms every factor by division, it never
 * emits a wrong factorization.
 *
 * Everything else (no rational root, no common factor) falls back to the
 * original common-integer-factor extraction below.
 *
 * @param expr - Expression string
 * @returns Factored expression string
 */
export function factor(expr: string): string {
  const univariateVars = variables(expr);
  if (univariateVars.length >= 2) {
    const mv = factorMultivariate(expr, univariateVars);
    if (mv === null) {
      // Fast path found nothing beyond integer content. Try the complete
      // Kronecker multivariate engine; use its factorization when it yields a
      // genuine (multi-factor or content) result, else fall through to the
      // legacy integer-GCD path below.
      const kron = factorMultivariateString(expr, univariateVars);
      if (kron !== null) return kron;
    } else {
      // Fast path produced a (possibly partial) factorization. If the complete
      // Kronecker engine refines it into STRICTLY more irreducible factors —
      // i.e. the fast path left a reducible cofactor whole — prefer that;
      // otherwise keep the fast path's exact byte output.
      const refined = factorMultivariateString(expr, univariateVars, mv.count + 1);
      if (refined !== null) return refined;
      return mv.text;
    }
  }
  if (univariateVars.length === 1) {
    try {
      const v = univariateVars[0];
      const dense = polyToDense(polyFromExpression(expr, [v]));
      if (degree(dense) >= 1 && !dense.every(isNearInt)) {
        // Rational coefficients (`x^2/2 - 1/2`): factor the integer polynomial that the common
        // denominator L gives (`x^2 - 1`) and divide the factored text by L. The polynomial is
        // irreducible over the rationals exactly when the integer polynomial is.
        const L = commonDenominator(dense);
        const scaled = scaleToSafeIntegers(dense);
        if (L !== null && L > 1 && scaled !== null) {
          const scaledText = cleanUnivariatePoly(scaled, v);
          const factored = factor(scaledText);
          return factored === scaledText ? expr : `${factored}/${L}`;
        }
      }
      if (degree(dense) >= 2 && dense.every(isNearInt)) {
        const intDense = dense.map((c) => Math.round(c));
        const { roots, remainder } = findRationalLinearFactors(intDense);
        if (roots.length > 0) {
          const factors = roots.map((r) => formatLinearFactor(r, v));
          if (degree(remainder) >= 2) {
            // Route the higher-degree remainder through the univariate ℤ
            // factorization engine; if it factors further, splice those
            // irreducibles in, otherwise render the (irreducible) remainder.
            const remExpr = cleanUnivariatePoly(remainder, v);
            const routed = factorPolynomialUnivariate(remExpr, v);
            factors.push(routed ?? `(${remExpr})`);
          } else if (degree(remainder) >= 1) {
            factors.push(`(${idealPolyToString(denseToPoly(remainder), [v])})`);
          } else if (remainder[0] !== 1) {
            factors.unshift(String(remainder[0]));
          }
          return collapseIdenticalFactors(factors.join('*'));
        }
        // No rational root remained: attempt a full higher-degree
        // factorization over ℤ/ℚ (e.g. x^4 + 3x^2 + 2 → (x^2+1)(x^2+2)).
        // The engine returns null for Q-irreducible inputs, so those fall
        // through to the legacy content-extraction path unchanged.
        const routed = factorPolynomialUnivariate(expr, v);
        if (routed !== null) return collapseIdenticalFactors(routed);
      }
    } catch (err) {
      // Not a pure single-variable integer polynomial, or no rational root
      // exists — fall back to the legacy GCD-based factoring below. Warn
      // first so a real engine regression doesn't hide silently behind the
      // (never-wrong) fallback.
      const message = err instanceof Error ? err.message : String(err);
      console.warn('factor: univariate engine path failed, falling back: ' + message);
    }
  }

  // Normalize subtraction so negative terms are handled as "+ -coeff*var"
  const normalized = replaceSpacedMinus(expr);
  const terms = splitOnPlus(normalized).filter((t) => t.trim() !== '');
  if (terms.length < 2) return expr;

  const coeffs: number[] = [];
  const varParts: string[] = [];

  for (const term of terms) {
    const numMatch = term.match(/^(-?\d+)\s*\*?\s*(.*)$/);
    // A rest that starts with "/", "^", "." or a digit means the match cut a number literal
    // (`2^3*x`, `2.5*y`, `2/3`): the leading integer is not the coefficient of the term.
    if (numMatch && /^[/^.\d]/.test(numMatch[2])) return expr;
    if (numMatch) {
      coeffs.push(parseInt(numMatch[1], 10));
      varParts.push(numMatch[2] || '1');
    } else {
      return expr;
    }
  }

  let g = Math.abs(coeffs[0]);
  for (let i = 1; i < coeffs.length; i++) {
    g = gcdNum(g, Math.abs(coeffs[i]));
  }

  if (g <= 1) return expr;

  const parts = coeffs.map((c, i) => {
    const reduced = c / g;
    if (varParts[i] === '1') return String(reduced);
    if (reduced === 1) return varParts[i];
    if (reduced === -1) return '-' + varParts[i];
    return reduced + '*' + varParts[i];
  });
  // A negative term after the first reads " - t", not " + -t".
  const inner = parts.reduce(
    (text, part, i) =>
      i === 0 ? part : part.startsWith('-') ? `${text} - ${part.slice(1)}` : `${text} + ${part}`,
    ''
  );

  return g + '*(' + inner + ')';
}

/**
 * Cancel common factors in a rational expression.
 *
 * **Univariate integer-coefficient rationals** (a single variable, e.g.
 * `(x^2-1)/(x-1)`) are cancelled EXACTLY via polynomial GCD: the numerator
 * and denominator are divided by `polynomialGCD(N, D)`, and any shared
 * integer content between the resulting numerator/denominator is cancelled
 * too (e.g. `(2*x^2-2)/(2*x-2) → x + 1`). When the GCD fully divides out the
 * denominator, the result collapses to a bare polynomial (no `/`); when a
 * nontrivial denominator remains, the result stays a (lower-degree)
 * fraction: `(x^3-1)/(x^2-1) → (x^2+x+1)/(x+1)`. This matches `sympy.cancel`.
 *
 * **Falls back** to the legacy numeric-only handling below for: purely
 * numeric fractions `a/b` (including compound `(a/b)/(c/d)`), the identical
 * numerator/denominator polynomial-string short-circuit (`(p) / (p) → 1`),
 * multivariate expressions, non-integer coefficients, and expressions whose
 * numerator/denominator share no non-trivial polynomial factor (returned
 * unchanged in that case).
 *
 * @param expr - Expression string (e.g., "6/4", "(2/3)/(4/9)", "(x^2-1)/(x-1)")
 * @returns Simplified expression
 */
export function cancel(expr: string): string {
  // Trivial identical-string case: (p) / (p) -> 1 for any non-empty p
  const sameMatch = expr.match(/^\s*\(([^()]+)\)\s*\/\s*\(\s*\1\s*\)\s*$/);
  if (sameMatch && sameMatch[1].trim().length > 0) return '1';

  // Univariate symbolic rational cancellation via polynomial GCD.
  const univariateVars = variables(expr);
  if (univariateVars.length === 1) {
    try {
      const v = univariateVars[0];
      const cleaned = expr.replace(/\s+/g, '');
      const topTerms = splitTopLevelSum(cleaned);
      if (topTerms.length === 1) {
        const { nums, dens } = splitProductChain(topTerms[0]);
        if (dens.length > 0) {
          const numStr = nums.length ? nums.join('*') : '1';
          const denStr = dens.join('*');
          const N = polyToDense(polyFromExpression(numStr, [v]));
          const D = polyToDense(polyFromExpression(denStr, [v]));
          if (N.every(isNearInt) && D.every(isNearInt)) {
            const Nint = N.map((c) => Math.round(c));
            const Dint = D.map((c) => Math.round(c));
            const g = polynomialGCD(Nint, Dint);

            if (degree(g) >= 1) {
              let Nq = polynomialQuotient(Nint, g).map((c) => Math.round(c * 1e6) / 1e6);
              let Dq = polynomialQuotient(Dint, g).map((c) => Math.round(c * 1e6) / 1e6);

              // Cancel any integer content shared by both the resulting
              // numerator and denominator, e.g. (2x^2-2)/(2x-2) -> x+1.
              let contentGcd = 0;
              for (const c of [...Nq, ...Dq]) contentGcd = gcdNum(contentGcd, Math.round(c));
              if (contentGcd > 1) {
                Nq = Nq.map((c) => c / contentGcd);
                Dq = Dq.map((c) => c / contentGcd);
              }

              // Normalize sign so the denominator's leading coefficient is positive.
              if (Dq[Dq.length - 1] < 0) {
                Nq = Nq.map((c) => -c);
                Dq = Dq.map((c) => -c);
              }

              if (degree(Dq) === 0) {
                const c = Dq[0];
                if (c !== 1) Nq = Nq.map((x) => x / c);
                return idealPolyToString(denseToPoly(Nq), [v]);
              }
              return `(${idealPolyToString(denseToPoly(Nq), [v])})/(${idealPolyToString(denseToPoly(Dq), [v])})`;
            }
          }
        }
      }
    } catch {
      // Not a pure single-variable integer-coefficient rational, or the
      // numerator/denominator share no non-trivial polynomial factor —
      // fall through to the numeric-only paths below (or the unchanged
      // return at the end).
    }
  }

  // Multivariate (and general exact-Q) rational cancellation via exact polynomial GCD.
  if (univariateVars.length >= 2) {
    const mvCancelled = cancelRationalExpr(expr);
    if (mvCancelled !== null) return mvCancelled;
  }

  // Plain numeric fraction
  const fracMatch = expr.match(/^\s*(-?\d+)\s*\/\s*(-?\d+)\s*$/);
  if (fracMatch) {
    const num = parseInt(fracMatch[1], 10);
    const den = parseInt(fracMatch[2], 10);
    if (den === 0) throw new Error('cancel: division by zero');
    const g = gcdNum(Math.abs(num), Math.abs(den));
    const rn = num / g;
    const rd = den / g;
    if (rd === 1) return String(rn);
    if (rd < 0) return -rn + '/' + -rd;
    return rn + '/' + rd;
  }

  // Compound fraction (a/b) / (c/d) -> (a*d) / (b*c), then cancel
  const compound = expr.match(
    /^\s*\(\s*(-?\d+)\s*\/\s*(-?\d+)\s*\)\s*\/\s*\(\s*(-?\d+)\s*\/\s*(-?\d+)\s*\)\s*$/
  );
  if (compound) {
    const a = parseInt(compound[1], 10);
    const b = parseInt(compound[2], 10);
    const c = parseInt(compound[3], 10);
    const d = parseInt(compound[4], 10);
    if (b === 0 || d === 0 || c === 0) throw new Error('cancel: division by zero');
    return cancel(`${a * d}/${b * c}`);
  }

  // Fallback for rational-coefficient univariate fractions (e.g. (x^2/2 - 1/2)/(x - 1))
  if (univariateVars.length === 1) {
    const exactCancelled = cancelRationalExpr(expr);
    if (exactCancelled !== null) return exactCancelled;
  }

  return expr;
}

/**
 * Combine a sum of rational terms into a single fraction over a common
 * denominator.
 *
 * **Univariate and multivariate rationals** (e.g. `1/x + 1/(x+1)`,
 * `1/x + 1/y`) are combined EXACTLY over a common denominator.
 * Purely numeric fractions (`1/2 + 1/3`) are reduced to lowest terms.
 *
 * @param expr - Expression string
 * @returns Combined expression
 */
export function together(expr: string): string {
  const univariateVars = variables(expr);
  if (univariateVars.length === 1) {
    try {
      const v = univariateVars[0];
      const terms = splitTopLevelSum(expr).map(splitProductChain);
      const denParts = terms.flatMap((t) => t.dens);
      if (denParts.length > 0) {
        const denominatorStr = denParts.map((d) => `(${d})`).join('*');
        const numeratorExpr = terms
          .map((t, i) => {
            const otherDens = terms.flatMap((t2, j) => (j === i ? [] : t2.dens));
            const parts = [...t.nums, ...otherDens].map((p) => `(${p})`);
            return parts.length ? parts.join('*') : '1';
          })
          .join(' + ');
        const numeratorStr = idealPolyToString(polyFromExpression(numeratorExpr, [v]), [v]);
        return `(${numeratorStr})/(${denominatorStr})`;
      }
    } catch {
      // Fall through to exact rational combiner
    }
  }
  if (univariateVars.length >= 2) {
    const mvCombined = togetherRationalExpr(expr);
    if (mvCombined !== null) return mvCombined;
  }

  const match = expr.match(/^\s*(-?\d+)\s*\/\s*(-?\d+)\s*\+\s*(-?\d+)\s*\/\s*(-?\d+)\s*$/);
  if (match) {
    const a = parseInt(match[1], 10);
    const b = parseInt(match[2], 10);
    const c = parseInt(match[3], 10);
    const d = parseInt(match[4], 10);
    const num = a * d + c * b;
    const den = b * d;
    const g = gcdNum(Math.abs(num), Math.abs(den));
    return num / g + '/' + den / g;
  }
  return expr;
}

/**
 * Partial fraction decomposition.
 *
 * **Univariate rational functions over Q** are decomposed exactly via
 * denominator factorization (`factorUnivariateZ`) and exact-Q Gauss-Jordan
 * partial-fraction solving, handling distinct linear factors, repeated linear
 * factors (`1/((x-1)^2*(x+2))`, `(x+3)/(x-1)^2`), irreducible quadratic and
 * higher-degree factors (`(x^3+1)/((x-1)*(x^2+1))`), non-monic denominators,
 * and improper rational functions.
 *
 * Purely numeric fractions (`7/3`) split into integer + proper remainder (`2 + 1/3`).
 *
 * @param expr - Expression string
 * @param variable - Optional decomposition variable (inferred when omitted)
 * @returns Decomposed expression
 */
export function apart(expr: string, variable?: string): string {
  const univariateVars = variables(expr);
  if (univariateVars.length === 1) {
    try {
      const v = variable ?? univariateVars[0];
      const topTerms = splitTopLevelSum(expr);
      if (topTerms.length === 1) {
        const { nums, dens } = splitProductChain(topTerms[0]);
        if (dens.length > 0) {
          const numStr = nums.length ? nums.join('*') : '1';
          const denStr = dens.join('*');
          const N = polyToDense(polyFromExpression(numStr, [v]));
          const D = polyToDense(polyFromExpression(denStr, [v]));
          if (degree(D) >= 1 && N.every(isNearInt) && D.every(isNearInt)) {
            let Nint = N.map((c) => Math.round(c));
            const Dint = D.map((c) => Math.round(c));

            let quotientPrefix = '';
            if (degree(Nint) >= degree(Dint)) {
              const q = polynomialQuotient(Nint, Dint);
              const r = polynomialRemainder(Nint, Dint);
              if (degree(r) === 0 && r[0] === 0) {
                return idealPolyToString(denseToPoly(q), [v]);
              }
              if (q.every(isNearInt) && r.every(isNearInt)) {
                quotientPrefix = `${idealPolyToString(denseToPoly(q), [v])} + `;
                Nint = r.map((c) => Math.round(c));
              }
            }

            const { roots, remainder, repeated } = findRationalLinearFactors(Dint);
            const hasQuotient = quotientPrefix !== '';
            if (
              !repeated &&
              degree(remainder) === 0 &&
              roots.length === degree(Dint) &&
              hasQuotient === degree(N) >= degree(D)
            ) {
              const Dprime = polyder(Dint);
              const termStrs = roots.map((root) => {
                const nAtRoot = ratPolyval(Nint, root);
                const dAtRoot = ratPolyval(Dprime, root);
                if (dAtRoot.n === 0) throw new Error('apart: derivative vanished at root');
                const a = ratReduce({
                  n: nAtRoot.n * dAtRoot.d,
                  d: nAtRoot.d * dAtRoot.n,
                });
                return formatPartialTerm(a, root, v);
              });
              return (quotientPrefix + termStrs.join(' + ')).replace(/\+ -/g, '- ');
            }
          }
        }
      }
    } catch {
      // Fall through to exact-Q partial-fraction engine below
    }
    // Exact-Q engine: handles repeated linear factors, irreducible quadratics,
    // higher-degree irreducibles, non-monic denominators, and rational coefficients.
    try {
      return exactPartialFractions(expr, variable).text;
    } catch {
      // Not a univariate rational function — fall through to numeric path
    }
  }

  const match = expr.match(/^\s*(-?\d+)\s*\/\s*(-?\d+)\s*$/);
  if (match) {
    const num = parseInt(match[1], 10);
    const den = parseInt(match[2], 10);
    const whole = Math.trunc(num / den);
    const remainder = num - whole * den;
    if (remainder === 0) return String(whole);
    return whole + ' + ' + remainder + '/' + den;
  }
  return expr;
}
