/**
 * Typed Algebra Functions
 *
 * Native TypeScript implementations of polynomial operations, expression
 * manipulation, and algebraic utilities. Polynomial functions work with
 * coefficient arrays where index corresponds to power (e.g., [1, 2, 3]
 * represents 1 + 2x + 3x^2). Expression manipulation functions operate
 * on string expressions.
 *
 * @packageDocumentation
 */

import { mathTyped } from '@danielsimonjr/mathts-core';
import { euclidSnap, factoryScope } from '@danielsimonjr/mathts-arithmetic/internal';
import {
  numberVector,
  type ScientificVector,
  type VectorMatrix,
  vectorCoordinates,
} from '@danielsimonjr/mathts-matrix/internal';
import {
  binaryVectorTransform,
  matrixVector,
  vectorResult,
  optionalVectorTransform,
  unaryVectorTransform,
  type OutputMatrix,
} from '../shared/vector-transform.js';
import {
  polyMulDispatch,
  polyDivModDispatch,
  resultantDispatch,
  discriminantDispatch,
  WASM_POLY_THRESHOLD,
} from '../wasm/poly/wasm-bridge.js';
import {
  polyFromExpression,
  polyToDenseCoefficients,
  buchberger,
  normalize as normalizePoly,
  polyToString as idealPolyToString,
  type Poly,
} from './polynomial/ideal.js';
import {
  factorPolynomialUnivariate,
  cleanUnivariatePoly,
  factorMultivariateString,
} from './factorization/index.js';
import { polyGcdZ } from './factorization/integer-poly.js';
import { toSamples } from '@danielsimonjr/mathts-core/factory-substrate';
import { renderPolynomial } from './polynomial/render.js';
import {
  PolynomialDegreeError,
  PolynomialSizeError,
  polynomialDegreeMessage,
  polynomialSizeMessage,
} from './polynomial/size-limits.js';
import { derivativeOfAdditiveTerms } from './expression-adapters/string-derivative.js';
import {
  rewriteCalls,
  topLevelFactors,
  isParenthesised,
  hasTopLevelComma,
} from './expression-adapters/call-rewrite.js';
import {
  collapseIdenticalFactors,
  tryPolynomialCanonicalForm,
} from './polynomial/canonical-form.js';

// =============================================================================
// Type Aliases
// =============================================================================

type f64 = number;

// =============================================================================
// Internal Helpers
// =============================================================================

/** Reserved math identifiers that are not variables */
const MATH_KEYWORDS = new Set([
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'atan',
  'atan2',
  'sinh',
  'cosh',
  'tanh',
  'asinh',
  'acosh',
  'atanh',
  'log',
  'ln',
  'log2',
  'log10',
  'exp',
  'sqrt',
  'cbrt',
  'abs',
  'ceil',
  'floor',
  'round',
  'sign',
  'pi',
  'e',
  'i',
  'Infinity',
  'NaN',
  'true',
  'false',
  'null',
  'undefined',
]);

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

// =============================================================================
// Polynomial Operations (12)
// =============================================================================

/**
 * Evaluate a polynomial at a given point using Horner's method.
 *
 * Coefficients are ordered by ascending power: coeffs[i] is the
 * coefficient of x^i. E.g., [1, 2, 3] represents 1 + 2x + 3x^2.
 *
 * @param input - Coefficient vector (index = power)
 * @param x - Point at which to evaluate
 * @returns The polynomial value at x
 *
 * @example
 * ```typescript
 * polyval([1, 2, 3], 2); // 1 + 2*2 + 3*4 = 17
 * polyval([1, 0, -1], 3); // 1 + 0 - 9 = -8
 * ```
 */
export function polyval(input: ScientificVector, x: f64): f64 {
  const coeffs = vectorCoordinates('polyval', input);
  if (coeffs.length === 0) return 0;
  let result: f64 = 0;
  for (let i = coeffs.length - 1; i >= 0; i--) {
    result = result * x + coeffs[i];
  }
  return result;
}

/**
 * Add two polynomials represented as coefficient arrays.
 *
 * @param a - First polynomial coefficients
 * @param b - Second polynomial coefficients
 * @returns Sum polynomial coefficients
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
 * Multiply two polynomials (convolution of coefficient arrays).
 *
 * @param a - First polynomial coefficients
 * @param b - Second polynomial coefficients
 * @returns Product polynomial coefficients
 *
 * Multiplies through `polyMulDispatch` (the shared `polyMulJS` kernel, or the
 * WASM kernel at or above `WASM_POLY_THRESHOLD` coefficients when the policy
 * allows), then strips high-end zeros with `trimPoly`.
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

/**
 * Compute the n-th derivative of a polynomial.
 *
 * @param coeffs - Polynomial coefficients (index = power)
 * @param n - Number of derivatives to take (default 1)
 * @returns Derivative polynomial coefficients
 *
 * @example
 * ```typescript
 * polyder([1, 2, 3]); // [2, 6] => derivative of 1+2x+3x^2
 * polyder([1, 2, 3, 4], 2); // [6, 24] => second derivative
 * ```
 */
export const polyder = /* @__PURE__ */ optionalVectorTransform(
  'polyder',
  'number',
  differentiateCoefficients
);

function differentiateCoefficients(coeffs: readonly number[], n: number = 1): number[] {
  if (n < 0 || !Number.isInteger(n)) {
    throw new Error('Derivative order must be a non-negative integer');
  }
  let result = [...coeffs];
  for (let k = 0; k < n; k++) {
    if (result.length <= 1) return [0];
    result = result.slice(1).map((c, i) => c * (i + 1));
  }
  return result;
}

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
function scaleToSafeIntegers(coeffs: number[]): number[] | null {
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
export const polynomialQuotient = /* @__PURE__ */ binaryVectorTransform(
  'polynomialQuotient',
  quotientCoefficients
);

function quotientCoefficients(a: number[], b: number[]): number[] {
  const [quotient] = polyDivMod(a, b);
  return quotient.length === 0 ? [0] : quotient;
}

/**
 * Compute the remainder of polynomial division a / b.
 *
 * @param a - Dividend polynomial coefficients
 * @param b - Divisor polynomial coefficients
 * @returns Remainder polynomial coefficients
 */
export const polynomialRemainder = /* @__PURE__ */ binaryVectorTransform(
  'polynomialRemainder',
  remainderCoefficients
);

function remainderCoefficients(a: number[], b: number[]): number[] {
  const [, remainder] = polyDivMod(a, b);
  return remainder.length === 0 ? [0] : remainder;
}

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
  const trimmed = trimPoly(vectorCoordinates('degree', coeffs));
  if (trimmed.length === 1 && trimmed[0] === 0) return 0;
  return trimmed.length - 1;
}

/**
 * Extract the coefficient list of a polynomial, trimming leading zeros.
 *
 * @param coeffs - Polynomial coefficients (index = power)
 * @returns Trimmed coefficient array
 */
export const coefficientList = /* @__PURE__ */ unaryVectorTransform('coefficientList', trimPoly);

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
  const t = trimPoly(vectorCoordinates('discriminant', coeffs));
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

function arrayDifferences(arr: number[], n: number = 1): number[] {
  if (n < 0 || !Number.isInteger(n)) {
    throw new Error('Difference order must be a non-negative integer');
  }
  let result = [...arr];
  for (let k = 0; k < n; k++) {
    if (result.length <= 1) return [];
    const next: number[] = new Array(result.length - 1);
    for (let i = 0; i < next.length; i++) {
      next[i] = result[i + 1] - result[i];
    }
    result = next;
  }
  return result;
}

function forwardDifferences(input: number[], order?: number): number[];
function forwardDifferences(input: VectorMatrix, order?: number): OutputMatrix;
function forwardDifferences(
  input: number[] | VectorMatrix,
  order?: number
): number[] | OutputMatrix;
function forwardDifferences(input: number[] | VectorMatrix, order?: number) {
  return matrixVector(input)
    ? vectorResult(input, arrayDifferences(numberVector('differences', input), order))
    : arrayDifferences(input, order);
}

/**
 * Compute finite differences of a sequence.
 *
 * The k-th finite difference of arr is computed by applying the forward
 * difference operator k times. Without a second argument, computes
 * first differences.
 *
 * @param arr - Input array
 * @param n - Number of difference iterations (default 1)
 * @returns Finite differences in the input vector representation
 *
 * @example
 * ```typescript
 * differences([1, 4, 9, 16]); // [3, 5, 7]
 * differences([1, 4, 9, 16], 2); // [2, 2]
 * ```
 */
export const differences = mathTyped('differences', {
  any: forwardDifferences,
  'any, any': forwardDifferences,
}) as unknown as typeof forwardDifferences;

// =============================================================================
// Expression Manipulation (12)
// =============================================================================

/**
 * Extract free variable names from an expression string.
 * Filters out known math function names and constants.
 *
 * @param expr - Expression string
 * @returns Sorted array of variable names
 *
 * @example
 * ```typescript
 * variables('x^2 + 2*y + sin(z)'); // ['x', 'y', 'z']
 * variables('pi * r^2'); // ['r']
 * ```
 */
export function variables(expr: string): string[] {
  const vars = new Set<string>();
  const regex = /[a-zA-Z_]\w*/g;
  // Blank the number literals first, so the exponent of `1e3` or `2.5E-3` is not read as the
  // name `e3` or `E`. A digit inside a name (`x2e3`) stays: the lookbehind skips it.
  const text = expr.replace(/(?<![A-Za-z_\d.])(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/g, ' ');
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    if (!MATH_KEYWORDS.has(match[0])) {
      vars.add(match[0]);
    }
  }
  return [...vars].sort();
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
  const divs: number[] = [];
  for (let i = 1; i <= m; i++) if (m % i === 0) divs.push(i);
  return divs;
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

    const ps = divisorsOf(cur[0]);
    const qs = divisorsOf(cur[cur.length - 1]);

    let found: Rat | null = null;
    let quotient: number[] | null = null;
    outer: for (const q of qs) {
      for (const pAbs of ps) {
        for (const sign of [1, -1]) {
          const candidate = ratReduce({ n: sign * pAbs, d: q });
          const divisor = trimPoly([-candidate.n, candidate.d]);
          const rem = polynomialRemainder(cur, divisor);
          if (rem.length === 1 && Math.abs(rem[0]) < 1e-6) {
            found = candidate;
            quotient = polynomialQuotient(cur, divisor).map((c) => Math.round(c * 1e6) / 1e6);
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

/**
 * Replace each constant subexpression that has no variable in it (`sqrt(2)`, `exp(1)`, `pi`,
 * `e`) with a placeholder name, so the polynomial reader sees an opaque factor.
 *
 * Each placeholder starts with a prefix that the input does not contain. Thus no name in the
 * input, and no source text that the caller writes back, can match a placeholder.
 *
 * @returns The rewritten text, a map from each placeholder to the source text it replaced, and
 *   a pattern that matches every placeholder
 */
function abstractConstantCalls(expr: string): {
  text: string;
  atoms: Map<string, string>;
  placeholder: RegExp;
} {
  let prefix = '__k';
  while (expr.includes(prefix)) prefix += '_';
  const atoms = new Map<string, string>();
  const known = new Map<string, string>();
  const place = (source: string): string => {
    let name = known.get(source);
    if (name === undefined) {
      name = `${prefix}${atoms.size}__`;
      known.set(source, name);
      atoms.set(name, source);
    }
    return name;
  };
  let text = '';
  let i = 0;
  while (i < expr.length) {
    const word = /^[A-Za-z_]\w*/.exec(expr.slice(i));
    if (!word || (i > 0 && /[\w.]/.test(expr[i - 1]))) {
      text += expr[i++];
      continue;
    }
    const end = i + word[0].length;
    let after = end;
    while (after < expr.length && expr[after] === ' ') after++;
    if (expr[after] === '(' && MATH_KEYWORDS.has(word[0])) {
      let depth = 0;
      let close = after;
      for (; close < expr.length; close++) {
        if (expr[close] === '(') depth++;
        else if (expr[close] === ')' && --depth === 0) break;
      }
      // Whitespace next to "(", ")" or "," separates no tokens, so `sqrt(2)` and `sqrt( 2)` are
      // one atom. Other whitespace can separate two tokens (`2 e -3` is not `2e-3`), so one
      // space stays there. A quote can open a string, where each space has meaning.
      const call = expr
        .slice(i, close + 1)
        .replace(/\s+/g, ' ')
        .replace(/ ?([(),]) ?/g, '$1');
      if (close < expr.length && !/["']/.test(call) && variables(call).length === 0) {
        text += place(call);
        i = close + 1;
        continue;
      }
    } else if ((word[0] === 'pi' || word[0] === 'e') && expr[after] !== '(') {
      text += place(word[0]);
      i = end;
      continue;
    }
    text += word[0];
    i = end;
  }
  return { text, atoms, placeholder: new RegExp(`${prefix}\\d+__`, 'g') };
}

/**
 * Expand an expression string by distributing multiplication over addition.
 *
 * **Polynomials in one OR MORE variables** (integer/non-negative-integer
 * powers, no function calls, division only by numeric constants) are expanded
 * EXACTLY via `polyFromExpression` + `polyToString`, collecting like terms. The text is the
 * canonical polynomial form (see `renderPolynomial`): descending lexicographic order, the
 * first variable most significant, and no unit coefficient, as in SymPy:
 * `expand('(x+1)^3')` → `'x^3 + 3*x^2 + 3*x + 1'`;
 * `expand('(x+y)^2')` → `'x^2 + 2*x*y + y^2'`;
 * `expand('(x+y)*(x-y)')` → `'x^2 - y^2'` (the `x*y` terms cancel).
 *
 * A constant counts as one more variable of the polynomial: `pi`, `e`, and a call to a
 * mathematical function that contains no variable (`sqrt(2)`, `exp(1)`, `log(2, 10)`). The
 * constant is kept as text and sorts before the variables:
 * `expand('sqrt(2)*(x+1)')` → `'sqrt(2)*x + sqrt(2)'`;
 * `expand('(pi+x)^2')` → `'pi^2 + 2*pi*x + x^2'`.
 * Each constant adds to the size of the result as a variable does.
 *
 * A polynomial above the degree limit (1000) or with more than 10000 terms has no fallback: the
 * call throws a `RangeError` (`PolynomialDegreeError` or `PolynomialSizeError`) at once.
 * `expand('(a+b+c+d+x)^20')` has 10626 terms and throws; `expand('(a+b+c+d+x)^19')` has 8855.
 *
 * Everything else (a function call that contains a variable, such as `sin(x)`, non-integer
 * exponents, division by a variable or by a constant call) falls back to the original
 * regex-based distributor below, which does NOT collect like terms.
 *
 * @param expr - Expression string
 * @returns Expanded expression string
 *
 * @example
 * ```typescript
 * expand('(a+b)*(c+d)'); // 'a*c + a*d + b*c + b*d'
 * expand('(x+1)^3');     // 'x^3 + 3*x^2 + 3*x + 1'
 * expand('(x+y)^2');     // 'x^2 + 2*x*y + y^2'
 * ```
 */
export function expand(expr: string): string {
  const vars = variables(expr);
  if (vars.length >= 1) {
    try {
      // A constant call such as sqrt(2) or exp(1) is one opaque factor: expand it as an extra
      // variable that sorts first, then write the call back.
      const { text, atoms, placeholder } = abstractConstantCalls(expr);
      if (atoms.size > 0) {
        try {
          const names = [...atoms.keys(), ...vars];
          const out = idealPolyToString(polyFromExpression(text, names), names);
          return out.replace(placeholder, (name) => atoms.get(name) ?? name);
        } catch (error) {
          // Any other error (also a PolynomialSizeError: this is the exact reading of the input,
          // so a polynomial with too many terms has no other reading) goes to the outer catch.
          if (!(error instanceof PolynomialDegreeError)) throw error;
          // Above the degree limit with the constants as factors: read the text without them
          // below, so the degree error is thrown only for a polynomial in the variables.
        }
      }
      return idealPolyToString(polyFromExpression(expr, vars), vars);
    } catch (error) {
      // A polynomial above the degree limit has no fallback: say so, as the CAS reader does.
      if (error instanceof PolynomialDegreeError) {
        throw new PolynomialDegreeError(`expand: ${polynomialDegreeMessage()}`);
      }
      if (error instanceof PolynomialSizeError) {
        throw new PolynomialSizeError(`expand: ${polynomialSizeMessage()}`);
      }
      // Not a pure polynomial in these variables (function call, non-integer
      // exponent, division by a non-constant, ...) — fall back below.
    }
  }

  let result = expr;

  // A group is a bare "(...)": the "(" of a function call such as sin(x) opens an argument list.
  // Handle (expr)^2 => (expr)*(expr), but only when the square stays one factor of a product.
  // After a "/" the rewrite changes the value (1/(s)^2 is 1/(s*s), not (1/s)*s). Before a further
  // "^" (right-associative power) or inside a longer exponent (^23, ^2.5) it changes the value too.
  result = result.replace(
    /(?<![\w.^])\(([^()]+)\)\^2/g,
    (whole: string, inner: string, offset: number, text: string) => {
      const before = text.slice(0, offset).trimEnd();
      const after = text.slice(offset + whole.length);
      if (before.endsWith('/') || /^\s*\^/.test(after) || /^[\w.(]/.test(after)) return whole;
      return `(${inner})*(${inner})`;
    }
  );

  // Split a factor into its additive terms, treating binary subtraction as a
  // signed term: "x - 2" → ["x", "-2"] (NOT ["x - 2"]). Without this the minus
  // dangled and `x*(x-2)` distributed to "x*x - 2" instead of "x*x + x*-2".
  // A minus after an operator is a sign, not a subtraction: the sum of an earlier product holds
  // terms such as "1*-4", and a cut there leaves "1*" and "-4" (the text "1**5"). The sign of an
  // exponent ("2e-3", "2.5E+2") is part of the number literal: a cut there leaves "2e" and "-3".
  const splitTerms = (factor: string): string[] =>
    factor
      .replace(/(?<=[\w.)])\s*(?<!(?<![\w.])[\d.]+[eE])-\s*/g, ' + -')
      .split(/\s*(?<!(?<![\w.])[\d.]+[eE])\+\s*/)
      .map((t) => t.trim())
      .filter((t) => t !== '');

  // Handle (a±b)*(c±d) by distributing
  const mulPattern = /(?<![\w.^])\(([^()]+)\)\s*\*\s*\(([^()]+)\)/g;
  let match: RegExpExecArray | null;

  while ((match = mulPattern.exec(result)) !== null) {
    const before = result.slice(0, match.index).trimEnd();
    const after = result.slice(match.index + match[0].length).trimStart();
    // A product after "/" or "^", or before a power, is not a free factor: splicing a sum there
    // changes the value. Leave that product as it is and look for the next one.
    if (before.endsWith('/') || before.endsWith('^') || after.startsWith('^')) {
      mulPattern.lastIndex = match.index + 1;
      continue;
    }
    const leftTerms = splitTerms(match[1]);
    const rightTerms = splitTerms(match[2]);
    const products: string[] = [];
    for (const l of leftTerms) {
      for (const r of rightTerms) {
        products.push(l.trim() + '*' + r.trim());
      }
    }
    // The sum is one factor of its neighbours: "2*(a+b)*(c+d)", "x-(a+b)*(c+d)" and
    // "(a+b)*(c+d)/2" need the parentheses, or the sign, the divisor or the factor binds to one term.
    const sum = products.join(' + ');
    result =
      result.slice(0, match.index) +
      (before === '' && after === '' ? sum : `(${sum})`) +
      result.slice(match.index + match[0].length);
    mulPattern.lastIndex = 0;
  }

  return result;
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
  const normalized = expr.replace(/\s*-\s*/g, ' + -');
  const terms = normalized.split(/\s*\+\s*/).filter((t) => t.trim() !== '');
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
 * Collect like terms with respect to a variable.
 *
 * @param expr - Expression string
 * @param variable - Variable to collect terms for
 * @returns Expression with collected terms
 */
export function collect(expr: string, variable: string): string {
  // Normalize subtraction so negative terms are handled as "+ -coeff*var"
  const normalized = expr.replace(/\s*-\s*/g, ' + -');
  const terms = normalized.split(/\s*\+\s*/).filter((t) => t.trim() !== '');
  const byPower = new Map<number, number>();

  for (const term of terms) {
    const trimmed = term.trim();
    const powerRe = new RegExp('(-?\\d*\\.?\\d*)\\s*\\*?\\s*' + variable + '\\^(\\d+)');
    const linearRe = new RegExp('(-?\\d*\\.?\\d*)\\s*\\*?\\s*' + variable + '(?!\\^)(?!\\w)');
    const powerMatch = trimmed.match(powerRe);
    const linearMatch = trimmed.match(linearRe);

    if (powerMatch) {
      const coeff =
        powerMatch[1] === '' || powerMatch[1] === '+'
          ? 1
          : powerMatch[1] === '-'
            ? -1
            : parseFloat(powerMatch[1]);
      const power = parseInt(powerMatch[2], 10);
      byPower.set(power, (byPower.get(power) ?? 0) + coeff);
    } else if (linearMatch) {
      const coeff =
        linearMatch[1] === '' || linearMatch[1] === '+'
          ? 1
          : linearMatch[1] === '-'
            ? -1
            : parseFloat(linearMatch[1]);
      byPower.set(1, (byPower.get(1) ?? 0) + coeff);
    } else {
      const val = parseFloat(trimmed);
      if (!isNaN(val)) {
        byPower.set(0, (byPower.get(0) ?? 0) + val);
      } else {
        return expr;
      }
    }
  }

  return renderPolynomial(
    [...byPower].map(([power, coeff]) => ({ exps: [power], coeff: String(coeff) })),
    [variable]
  );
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

  return expr;
}

/**
 * Combine a sum of rational terms into a single fraction over a common
 * (not necessarily lowest) denominator.
 *
 * **Univariate rationals** (a single variable, e.g. `1/x + 1/(x+1)`) are
 * combined EXACTLY: the common denominator is the product of every term's
 * denominator, and the numerator is the exact polynomial sum
 * `Σ numᵢ · Π_{j≠i} denⱼ`, simplified via `polyFromExpression`/`polyToString`:
 * `together('1/x + 1/(x+1)')` → `'(2*x + 1)/((x)*((x+1)))'`.
 *
 * Everything else (no variable, i.e. purely numeric) falls back to the
 * original numeric-fraction addition below.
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
      // Not a pure single-variable rational expression — fall back to the
      // legacy numeric-only path below.
    }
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
 * **Univariate rationals with a fully-factorable denominator** (distinct
 * rational roots only — repeated roots are out of scope) are decomposed via
 * the cover-up/residue method: `apart('1/(x^2-1)')` →
 * `'1/(2*(x - 1)) - 1/(2*(x + 1))'`. An improper fraction (numerator degree ≥
 * denominator degree) is first split into a polynomial quotient + proper
 * remainder via `polynomialQuotient`/`polynomialRemainder`.
 *
 * Everything else (no variable — i.e. purely numeric — multiple variables,
 * or a denominator that doesn't factor into distinct rational linear
 * factors) falls back to the original numeric-only path below.
 *
 * @param expr - Expression string
 * @returns Decomposed expression
 */
export function apart(expr: string): string {
  const univariateVars = variables(expr);
  if (univariateVars.length === 1) {
    try {
      const v = univariateVars[0];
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
              quotientPrefix = `${idealPolyToString(denseToPoly(q), [v])} + `;
              Nint = r.map((c) => Math.round(c));
            }

            const { roots, remainder, repeated } = findRationalLinearFactors(Dint);
            if (!repeated && degree(remainder) === 0 && roots.length === degree(Dint)) {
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
      // Not a pure single-variable rational expression, or the denominator
      // doesn't factor into distinct rational linear factors — fall back to
      // the legacy numeric-only path below.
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

/**
 * Expand trigonometric expressions using angle addition formulas.
 *
 * @param expr - Expression string
 * @returns Expanded expression
 */
export function trigExpand(expr: string): string {
  let result = expr;
  result = result.replace(/sin\(2\s*\*?\s*([a-zA-Z_]\w*)\)/g, '2*sin($1)*cos($1)');
  result = result.replace(/cos\(2\s*\*?\s*([a-zA-Z_]\w*)\)/g, 'cos($1)^2 - sin($1)^2');
  result = result.replace(/sin\((\w+)\s*\+\s*(\w+)\)/g, 'sin($1)*cos($2) + cos($1)*sin($2)');
  result = result.replace(/cos\((\w+)\s*\+\s*(\w+)\)/g, 'cos($1)*cos($2) - sin($1)*sin($2)');
  return result;
}

/**
 * Reduce trigonometric expressions using product-to-sum formulas.
 *
 * @param expr - Expression string
 * @returns Reduced expression
 */
export function trigReduce(expr: string): string {
  let result = expr;
  result = result.replace(/sin\((\w+)\)\s*\*\s*cos\(\1\)/g, 'sin(2*$1)/2');
  result = result.replace(/cos\((\w+)\)\s*\*\s*sin\(\1\)/g, 'sin(2*$1)/2');
  result = result.replace(/cos\((\w+)\)\^2\s*-\s*sin\(\1\)\^2/g, 'cos(2*$1)');
  result = result.replace(/sin\((\w+)\)\^2\s*\+\s*cos\(\1\)\^2/g, '1');
  result = result.replace(/cos\((\w+)\)\^2\s*\+\s*sin\(\1\)\^2/g, '1');
  return result;
}

/**
 * Convert trigonometric functions to exponential form using Euler's formula.
 *
 * Each sin, cos and tan call is rewritten from the innermost argument outward. An
 * argument that is not a bare name or number gets parentheses, and each result is
 * parenthesised, so the output has the same value as the input at every operator
 * precedence. Other functions (`asin`, `sinh`) pass through unchanged. A call that is
 * the right side of an implicit product after a name or an index (`x sin(y)`,
 * `x[1] sin(y)`) stays as written; write the product with `*` to get the rewrite.
 * A method call (`x.sin(y)`), a call with no argument or with two or more (`sin()`, `sin(x, y)`) and text in a string
 * literal or a comment also stay as written.
 *
 * @param expr - Expression string
 * @returns Expression with trig replaced by exponentials
 */
export function trigToExp(expr: string): string {
  const group = (arg: string): string => (/^[A-Za-z0-9_.]+$/.test(arg) ? arg : `(${arg})`);
  const rules: Record<string, (w: string) => string> = {
    sin: (w) => `((exp(i*${w}) - exp(-i*${w}))/(2*i))`,
    cos: (w) => `((exp(i*${w}) + exp(-i*${w}))/2)`,
    tan: (w) => `((exp(i*${w}) - exp(-i*${w}))/(i*(exp(i*${w}) + exp(-i*${w}))))`,
  };
  return rewriteCalls(expr, ['sin', 'cos', 'tan'], (name, raw, groupEnd) =>
    raw.trim() === '' || hasTopLevelComma(raw, groupEnd)
      ? undefined
      : rules[name](group(trigToExp(raw).trim()))
  );
}

/**
 * Convert exponential expressions to trigonometric form.
 *
 * An `exp` call is rewritten when its argument is a product with a factor `i` or `-i`
 * (`exp(i*x)`, `exp(-i*(x+1))`, `exp(2*i*x)`, `exp(x*i)`). The other factors are the
 * angle. A factor can be an implicit product (`exp(i*2 x)`). Any other call stays as
 * written: a sum (`exp(i*x+1)`), an argument with an operator other than `*`, `/`,
 * `^`, `!` and `'`, a word operator (`exp(i*x mod 2)`), a matrix or a string in the
 * product, a second argument (`exp(i*x, y)`), unbalanced input, a method call
 * (`x.exp(i*y)`), text in a string literal or a comment, and a call that is the right
 * side of an implicit product after a name or an index (`x exp(i*y)`). The angle is
 * parenthesised when it is not a bare name, a number or already in parentheses, and
 * each result is parenthesised, so the output has the value of the input.
 *
 * @param expr - Expression string
 * @returns Expression with exponentials replaced by trig
 */
export function expToTrig(expr: string): string {
  return rewriteCalls(expr, ['exp'], (_name, raw, groupEnd) => {
    const factors = topLevelFactors(raw, groupEnd);
    const at = factors?.findIndex((factor) => /^[+-]?\s*i$/.test(factor)) ?? -1;
    if (factors === undefined || at < 0 || factors.length < 2) return undefined;
    const sign = factors[at].startsWith('-') ? '-' : '+';
    factors.splice(at, 1);
    // Only the angle is scanned again. A call that stays as written is not scanned again.
    // A factor that ends with a dot (`2.`) gets a space, because `2.*x` reads as `2 .* x`.
    const product = factors.reduce(
      (left, right) => `${left}${left.endsWith('.') ? ' ' : ''}*${right}`
    );
    const angle = expToTrig(product);
    const w = /^[A-Za-z0-9_.]+$/.test(angle) || isParenthesised(angle) ? angle : `(${angle})`;
    return `(cos(${w}) ${sign} i*sin(${w}))`;
  });
}

// =============================================================================
// Other (12)
// =============================================================================

/**
 * Compute the tangent line to a function at a given point.
 *
 * @param f - Function to differentiate
 * @param x0 - Point at which to compute tangent
 * @returns Tuple [slope, intercept]
 *
 * @example
 * ```typescript
 * tangentLine(x => x**2, 3); // [6, -9] => y = 6x - 9
 * ```
 */
export function tangentLine(f: (x: number) => number, x0: f64): [f64, f64] {
  const h = 1e-8;
  const slope: f64 = (f(x0 + h) - f(x0 - h)) / (2 * h);
  const y0: f64 = f(x0);
  const intercept: f64 = y0 - slope * x0;
  return [slope, intercept];
}

/**
 * Reduce an expression to its simplest form.
 *
 * @param expr - Expression string
 * @returns Reduced expression
 */
export function reduce(expr: string): string {
  const trimmed = expr.trim();
  try {
    if (/^[\d\s+\-*/().^]+$/.test(trimmed)) {
      const jsExpr = trimmed.replace(/\^/g, '**');
      const result = Function('"use strict"; return (' + jsExpr + ')')();
      if (typeof result === 'number' && isFinite(result)) {
        return String(result);
      }
    }
  } catch {
    // Fall through
  }
  return trimmed;
}

/**
 * Combine two expressions by addition.
 *
 * @param a - First expression
 * @param b - Second expression
 * @returns Combined expression string
 */
export function combine(a: string, b: string): string {
  return a.trim() + ' + ' + b.trim();
}

/**
 * Expand complex-valued expressions using i^2 = -1.
 *
 * @param expr - Expression string
 * @returns Expanded expression
 */
export function complexExpand(expr: string): string {
  let result = expr;
  result = result.replace(/i\^2/g, '(-1)');
  result = result.replace(/i\s*\*\s*i/g, '(-1)');
  return result;
}

/**
 * Convert expression to a canonical normal form.
 *
 * @param expr - Expression string
 * @returns Normal form expression
 */
export function normalForm(expr: string): string {
  const terms = expr
    .split(/\s*\+\s*/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0);
  terms.sort();
  return terms.join(' + ') || '0';
}

/**
 * Expand powers in an expression.
 *
 * @param expr - Expression string
 * @returns Expanded expression
 */
export function powerExpand(expr: string): string {
  let result = expr;
  result = result.replace(/\((\w+)\s*\*\s*(\w+)\)\^(\d+)/g, '$1^$3 * $2^$3');
  result = result.replace(
    /\((\w+)\^(\d+)\)\^(\d+)/g,
    (_: string, base: string, m: string, n: string) => base + '^' + parseInt(m) * parseInt(n)
  );
  return result;
}

/**
 * Full simplification -- more aggressive than basic simplify.
 *
 * @param expr - Expression string
 * @returns Fully simplified expression
 */
export function fullSimplify(expr: string): string {
  let result = expr.trim();

  // Remove multiplication by 1
  result = result.replace(/\b1\s*\*\s*/g, '');
  result = result.replace(/\s*\*\s*1\b/g, '');

  // Remove addition of 0
  result = result.replace(/\b0\s*\+\s*/g, '');
  result = result.replace(/\s*\+\s*0\b/g, '');

  // x^0 => 1
  result = result.replace(/\w+\^0\b/g, '1');

  // x^1 => x
  result = result.replace(/(\w+)\^1\b/g, '$1');

  // 0*anything => 0
  result = result.replace(/\b0\s*\*\s*[^+-]*/g, '0');

  // Try numeric reduction
  result = reduce(result);

  const canonical = tryPolynomialCanonicalForm(result);
  if (canonical) result = canonical;

  return result;
}

/**
 * Extract an element from an array at the specified index.
 *
 * @param arr - Input array
 * @param index - Zero-based index
 * @returns The element at the given index
 */
export function element<T>(arr: T[], index: number): T {
  if (index < 0 || index >= arr.length) {
    throw new Error('Index ' + index + ' out of bounds for array of length ' + arr.length);
  }
  return arr[index];
}

/**
 * Eliminate a variable from a system of polynomial equations (`"lhs = rhs"`
 * strings) by computing the ELIMINATION IDEAL: a lex Gröbner basis with the
 * eliminated variable ordered first, keeping the basis elements free of it.
 * Returns the surviving relations as `"<poly> = 0"` strings.
 *
 * B-5: the former implementation returned decorative strings
 * (`"(A) - (B) [x eliminated]"`) — not equations — and echoed non-equation
 * input unchanged. It now performs real elimination and throws on input it
 * cannot parse as polynomial equations.
 *
 * @param system - Array of equation strings (`"lhs = rhs"` — the `=` is required)
 * @param variable - Variable to eliminate
 * @returns The eliminated system as `"<poly> = 0"` strings
 */
export function eliminate(system: string[], variable: string): string[] {
  // Discover the variable set from the equations themselves (AST symbols).
  const symbols = new Set<string>();
  const polysSrc: string[] = [];
  for (const eq of system) {
    const parts = eq.split('=');
    if (parts.length !== 2) {
      throw new Error(`eliminate: '${eq}' is not an equation (expected exactly one '=')`);
    }
    const polySrc = `(${parts[0]}) - (${parts[1]})`;
    polysSrc.push(polySrc);
    for (const m of polySrc.matchAll(/[A-Za-z_][A-Za-z0-9_]*/g)) symbols.add(m[0]);
  }
  if (!symbols.has(variable)) {
    // Nothing to eliminate — the system is already free of the variable.
    return polysSrc.map((s) => `${s} = 0`);
  }
  // Lex order with the eliminated variable FIRST (most significant), so the
  // basis elements whose leading terms avoid it form the elimination ideal.
  const vars = [variable, ...[...symbols].filter((s) => s !== variable).sort()];
  const parsed = polysSrc.map((s) => polyFromExpression(s, vars));
  const basis = buchberger(parsed);
  const survived = basis.filter((b) => b.every((t) => t.powers[0] === 0));
  if (survived.length === 0) {
    throw new Error(
      `eliminate: no relations survive eliminating '${variable}' (system may be underdetermined)`
    );
  }
  return survived.map((b) => `${idealPolyToString(b, vars)} = 0`);
}

/**
 * Compute a partial derivative of an expression string with respect
 * to a variable using basic symbolic differentiation rules.
 *
 * @param expr - Expression string
 * @param variable - Variable to differentiate with respect to
 * @returns Derivative expression string
 */
export function symbolicPartialDerivative(expr: string, variable: string): string {
  const termwise = derivativeOfAdditiveTerms(expr, variable);
  // The term reader cannot read a term such as `x^2*y` (a power of the variable and another
  // symbol): it leaves a `d/dx(...)` placeholder in the text. The expression derivative reads
  // the whole tree, so use it for that input. It is read at call time from the factory scope,
  // which `factories/index.ts` fills: a static import of that module closes an import cycle.
  if (!termwise.includes(`d/d${variable}(`)) return termwise;
  const treeDerivative = factoryScope.derivative as
    ((expression: string, variable: string) => { toString(): string }) | undefined;
  if (treeDerivative === undefined) return termwise;
  try {
    return treeDerivative(expr, variable).toString();
  } catch {
    return termwise;
  }
}

/**
 * Expand special function expressions.
 *
 * @param expr - Expression string
 * @returns Expanded expression
 */
export function functionExpand(expr: string): string {
  let result = expr;
  result = result.replace(/exp\((\w+)\s*\+\s*(\w+)\)/g, 'exp($1)*exp($2)');
  result = result.replace(/ln\((\w+)\s*\*\s*(\w+)\)/g, 'ln($1) + ln($2)');
  result = result.replace(/ln\((\w+)\s*\/\s*(\w+)\)/g, 'ln($1) - ln($2)');
  result = result.replace(/ln\((\w+)\^(\d+)\)/g, '$2*ln($1)');
  return result;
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
  const pt = trimPoly(vectorCoordinates('resultant', p));
  const qt = trimPoly(vectorCoordinates('resultant', q));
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
// Combined Export
// =============================================================================

/**
 * All algebra functions combined.
 */
export const typedAlgebra = {
  // Polynomial Operations
  polyval,
  polyadd,
  polymul,
  polyder,
  polynomialGCD,
  polynomialLCM,
  polynomialQuotient,
  polynomialRemainder,
  degree,
  coefficientList,
  discriminant,
  differences,

  // Expression Manipulation
  expand,
  factor,
  collect,
  variables,
  cancel,
  together,
  apart,
  trigExpand,
  trigReduce,
  trigToExp,
  expToTrig,

  // Other
  tangentLine,
  reduce,
  combine,
  complexExpand,
  normalForm,
  powerExpand,
  fullSimplify,
  element,
  eliminate,
  symbolicPartialDerivative,
  functionExpand,
  resultant,
};
