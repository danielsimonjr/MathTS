/**
 * Algebraic number representation and exact rational operations (`AlgebraicNumber`,
 * `AlgebraicIntegerQ`, `AlgebraicNumberDenominator`, `AlgebraicNumberNorm`,
 * `AlgebraicNumberPolynomial`, `AlgebraicNumberTrace`, `AlgebraicUnitQ`).
 *
 * Every element `alpha` of a number field `K = Q(theta)` (where `theta` has monic
 * minimal polynomial `minPoly` in ascending power order `[a0, a1, ..., a_{d-1}, 1]`)
 * is represented as a reduced polynomial `c0 + c1*theta + ... + c_{d-1}*theta^{d-1}`
 * with exact {@link Fraction} coefficients. All traces, norms, minimal polynomials,
 * integrality tests, denominators, and unit tests are computed in exact `BigInt`
 * rational arithmetic without floating-point rounding.
 *
 * @packageDocumentation
 */

import {
  Fraction,
  FRACTION_ONE,
  FRACTION_ZERO,
  isBigNumber,
  isComplex,
  isFraction,
} from '@danielsimonjr/mathts-core';
import { gcdBigInt } from '@danielsimonjr/mathts-core/internal';
import { eulerPhiBigInt, factorizeBigInt } from '../../combinatorics/integers.js';
import { rationalApproximation } from './rationals.js';

/** Scalar coefficient accepted when constructing polynomials or algebraic numbers. */
export type RationalCoeff = number | bigint | Fraction;

/**
 * Exact element of an algebraic number field `K = Q(theta)`.
 *
 * Both `minPoly` and `coeffs` are stored in ascending power order (`[c0, c1, ...]`,
 * matching MathTS polynomial conventions: `c0 + c1*x + ...`).
 */
export interface AlgebraicNumber {
  /** Structural type tag for runtime identification. */
  readonly type: 'AlgebraicNumber';
  /** Monic defining polynomial of `theta` in ascending order `[a0, a1, ..., 1]`. */
  readonly minPoly: readonly Fraction[];
  /** Power-basis coordinates `[c0, c1, ..., c_{d-1}]` with `alpha = sum c_i * theta^i`. */
  readonly coeffs: readonly Fraction[];
  /** Degree `d = minPoly.length - 1` of the ambient number field `Q(theta)`. */
  readonly degree: number;
}

/** Values accepted by algebraic-number queries. */
export type AlgebraicInput = AlgebraicNumber | number | bigint | Fraction;

/** Convert a `RationalCoeff` to an exact `Fraction`. */
export function coeffToFraction(v: unknown, fnName: string): Fraction {
  if (isFraction(v)) return v;
  if (typeof v === 'bigint') return new Fraction(v, 1n);
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) {
      throw new RangeError(`${fnName}: numeric coefficient must be finite`);
    }
    if (Number.isSafeInteger(v)) {
      return new Fraction(BigInt(v), 1n);
    }
    return rationalApproximation(v, 0);
  }
  throw new TypeError(`${fnName}: expected number, bigint, or Fraction coefficient`);
}

/**
 * Runtime type guard for {@link AlgebraicNumber}.
 *
 * @param value - Value to test
 * @returns `true` if `value` is an `AlgebraicNumber` object
 */
export function isAlgebraicNumber(value: unknown): value is AlgebraicNumber {
  if (typeof value !== 'object' || value === null) return false;
  const rec = value as Partial<AlgebraicNumber>;
  return (
    rec.type === 'AlgebraicNumber' &&
    Array.isArray(rec.minPoly) &&
    Array.isArray(rec.coeffs) &&
    typeof rec.degree === 'number'
  );
}

// =============================================================================
// Exact Q[x] Polynomial Helpers (ascending power order)
// =============================================================================

/** Trim trailing zero coefficients from an ascending rational polynomial. */
export function polyTrimQ(p: readonly Fraction[]): Fraction[] {
  let end = p.length;
  while (end > 0 && p[end - 1].numerator === 0n) end--;
  return p.slice(0, end);
}

/** Convert an ascending polynomial to monic form over Q. */
export function polyMakeMonicQ(p: readonly Fraction[], fnName: string): Fraction[] {
  const trimmed = polyTrimQ(p);
  if (trimmed.length < 2) {
    throw new RangeError(`${fnName}: defining polynomial must have degree >= 1`);
  }
  const lead = trimmed[trimmed.length - 1];
  return trimmed.map((c) => c.div(lead));
}

/** Multiply two ascending polynomials over Q. */
export function polyMulQ(a: readonly Fraction[], b: readonly Fraction[]): Fraction[] {
  const at = polyTrimQ(a);
  const bt = polyTrimQ(b);
  if (at.length === 0 || bt.length === 0) return [];
  const out: Fraction[] = new Array<Fraction>(at.length + bt.length - 1).fill(FRACTION_ZERO);
  for (let i = 0; i < at.length; i++) {
    if (at[i].numerator === 0n) continue;
    for (let j = 0; j < bt.length; j++) {
      if (bt[j].numerator === 0n) continue;
      out[i + j] = out[i + j].add(at[i].mul(bt[j]));
    }
  }
  return polyTrimQ(out);
}

/** Polynomial division with remainder `a = q * b + r` over Q. */
export function polyDivModQ(
  a: readonly Fraction[],
  b: readonly Fraction[]
): { q: Fraction[]; r: Fraction[] } {
  const bt = polyTrimQ(b);
  if (bt.length === 0) throw new RangeError('polyDivModQ: division by zero polynomial');
  const r = polyTrimQ(a);
  const degB = bt.length - 1;
  const leadB = bt[degB];
  if (r.length < bt.length) {
    return { q: [], r };
  }
  const q: Fraction[] = new Array<Fraction>(r.length - degB).fill(FRACTION_ZERO);
  for (let i = r.length - 1; i >= degB; i--) {
    const c = r[i];
    if (c.numerator === 0n) continue;
    const factor = c.div(leadB);
    q[i - degB] = factor;
    for (let j = 0; j <= degB; j++) {
      r[i - degB + j] = r[i - degB + j].sub(factor.mul(bt[j]));
    }
  }
  return { q: polyTrimQ(q), r: polyTrimQ(r) };
}

/** Monic polynomial GCD over Q. */
export function polyGcdQ(a: readonly Fraction[], b: readonly Fraction[]): Fraction[] {
  let x = polyTrimQ(a);
  let y = polyTrimQ(b);
  while (y.length > 0) {
    const { r } = polyDivModQ(x, y);
    x = y;
    y = r;
  }
  if (x.length === 0) return [];
  const lead = x[x.length - 1];
  return x.map((c) => c.div(lead));
}

/** Formal derivative of an ascending polynomial over Q. */
export function polyDerivativeQ(p: readonly Fraction[]): Fraction[] {
  if (p.length <= 1) return [];
  const out: Fraction[] = [];
  for (let i = 1; i < p.length; i++) {
    out.push(p[i].mul(new Fraction(BigInt(i), 1n)));
  }
  return polyTrimQ(out);
}

/** Reduce an ascending polynomial modulo a monic defining polynomial of degree `d`. */
function polyModMonic(p: readonly Fraction[], minPoly: readonly Fraction[]): Fraction[] {
  const d = minPoly.length - 1;
  const { r } = polyDivModQ(p, minPoly);
  const out = new Array<Fraction>(d).fill(FRACTION_ZERO);
  for (let i = 0; i < r.length && i < d; i++) {
    out[i] = r[i];
  }
  return out;
}

// =============================================================================
// Exact Field Arithmetic and Linear Algebra over Q
// =============================================================================

/** Exact `BigInt` determinant via Bareiss fraction-free Gaussian elimination. */
export function detBigIntMatrix(matrix: readonly (readonly bigint[])[]): bigint {
  const n = matrix.length;
  if (n === 0) return 1n;
  if (n === 1) return matrix[0][0];
  const m: bigint[][] = matrix.map((row) => row.slice());
  let sign = 1n;
  let prevPivot = 1n;
  for (let k = 0; k < n - 1; k++) {
    if (m[k][k] === 0n) {
      let swapRow = -1;
      for (let i = k + 1; i < n; i++) {
        if (m[i][k] !== 0n) {
          swapRow = i;
          break;
        }
      }
      if (swapRow === -1) return 0n;
      const tmp = m[k];
      m[k] = m[swapRow];
      m[swapRow] = tmp;
      sign = -sign;
    }
    const pivot = m[k][k];
    for (let i = k + 1; i < n; i++) {
      for (let j = k + 1; j < n; j++) {
        m[i][j] = (m[i][j] * pivot - m[i][k] * m[k][j]) / prevPivot;
      }
      m[i][k] = 0n;
    }
    prevPivot = pivot;
  }
  return sign * m[n - 1][n - 1];
}

/** Exact determinant of a `Fraction[][]` matrix via LCM scaling and Bareiss elimination. */
export function detFractionMatrix(matrix: readonly (readonly Fraction[])[]): Fraction {
  const n = matrix.length;
  if (n === 0) return FRACTION_ONE;
  const rowDenoms: bigint[] = [];
  const intMat: bigint[][] = [];
  let denomProd = 1n;
  for (let i = 0; i < n; i++) {
    let lcm = 1n;
    for (let j = 0; j < n; j++) {
      const d = matrix[i][j].denominator;
      lcm = (lcm / gcdBigInt(lcm, d)) * d;
    }
    rowDenoms.push(lcm);
    denomProd *= lcm;
    intMat.push(matrix[i].map((f) => f.numerator * (lcm / f.denominator)));
  }
  const detInt = detBigIntMatrix(intMat);
  return new Fraction(detInt, denomProd);
}

/** Multiply two elements of the same number field `K = Q(theta)`. */
export function algMul(a: AlgebraicNumber, b: AlgebraicNumber): AlgebraicNumber {
  const prod = polyMulQ(a.coeffs, b.coeffs);
  const reduced = polyModMonic(prod, a.minPoly);
  return {
    type: 'AlgebraicNumber',
    minPoly: a.minPoly,
    coeffs: reduced,
    degree: a.degree,
  };
}

/** Raise an `AlgebraicNumber` to a non-negative integer power via binary exponentiation. */
export function algPow(a: AlgebraicNumber, exp: number): AlgebraicNumber {
  const d = a.degree;
  const oneCoeffs = new Array<Fraction>(d).fill(FRACTION_ZERO);
  oneCoeffs[0] = FRACTION_ONE;
  let result: AlgebraicNumber = {
    type: 'AlgebraicNumber',
    minPoly: a.minPoly,
    coeffs: oneCoeffs,
    degree: d,
  };
  let base = a;
  let e = exp;
  while (e > 0) {
    if ((e & 1) === 1) result = algMul(result, base);
    e >>= 1;
    if (e > 0) base = algMul(base, base);
  }
  return result;
}

/**
 * Build the `d x d` rational multiplication matrix `M_alpha` representing `x -> alpha * x`
 * in the power basis `{1, theta, ..., theta^{d-1}}` (column `j` is `alpha * theta^j`).
 */
export function algMultiplicationMatrix(alpha: AlgebraicNumber): Fraction[][] {
  const d = alpha.degree;
  const mat: Fraction[][] = Array.from({ length: d }, () =>
    new Array<Fraction>(d).fill(FRACTION_ZERO)
  );
  // Start with col 0 = alpha * 1 = alpha.
  let cur = alpha.coeffs.slice();
  for (let col = 0; col < d; col++) {
    for (let row = 0; row < d; row++) {
      mat[row][col] = cur[row];
    }
    if (col + 1 < d) {
      // Multiply cur by theta: shift up by 1 and reduce by minPoly.
      const shifted: Fraction[] = [FRACTION_ZERO, ...cur];
      cur = polyModMonic(shifted, alpha.minPoly);
    }
  }
  return mat;
}

/**
 * Compute the exact monic minimal polynomial of `alpha` over `Q` in ascending power order
 * by finding the first linear dependence among `1, alpha, alpha^2, ..., alpha^d` in `Q^d`.
 */
export function algMinimalPolynomial(alpha: AlgebraicNumber): Fraction[] {
  const d = alpha.degree;
  const oneCoeffs = new Array<Fraction>(d).fill(FRACTION_ZERO);
  oneCoeffs[0] = FRACTION_ONE;
  let pow: AlgebraicNumber = {
    type: 'AlgebraicNumber',
    minPoly: alpha.minPoly,
    coeffs: oneCoeffs,
    degree: d,
  };

  // Maintain echelon basis rows together with how each basis row was formed from powers of alpha.
  const pivotCols: number[] = [];
  const basisVecs: Fraction[][] = [];
  const basisCombs: Fraction[][] = [];

  for (let k = 0; k <= d; k++) {
    const v = pow.coeffs.slice();
    const comb = new Array<Fraction>(k + 1).fill(FRACTION_ZERO);
    comb[k] = FRACTION_ONE;

    // Reduce v against existing pivot basis vectors.
    for (let i = 0; i < basisVecs.length; i++) {
      const pCol = pivotCols[i];
      const factor = v[pCol];
      if (factor.numerator === 0n) continue;
      const bv = basisVecs[i];
      for (let j = 0; j < d; j++) {
        v[j] = v[j].sub(factor.mul(bv[j]));
      }
      const bc = basisCombs[i];
      for (let j = 0; j < bc.length; j++) {
        comb[j] = comb[j].sub(factor.mul(bc[j]));
      }
    }

    // Find first nonzero entry in reduced v.
    let pivot = -1;
    for (let j = 0; j < d; j++) {
      if (v[j].numerator !== 0n) {
        pivot = j;
        break;
      }
    }

    if (pivot === -1) {
      // Linear dependence found: comb[0] + comb[1]*x + ... + comb[k]*x^k = 0 (already monic).
      return comb;
    }

    // Normalize new pivot row so v[pivot] = 1.
    const invPivot = FRACTION_ONE.div(v[pivot]);
    for (let j = 0; j < d; j++) v[j] = v[j].mul(invPivot);
    for (let j = 0; j < comb.length; j++) comb[j] = comb[j].mul(invPivot);
    pivotCols.push(pivot);
    basisVecs.push(v);
    basisCombs.push(comb);

    pow = algMul(pow, alpha);
  }

  // Unreachable for a finite-dimensional algebra, since d+1 vectors in Q^d are linearly dependent.
  throw new Error('algMinimalPolynomial: failed to find linear dependence');
}

/**
 * Exact test whether an `AlgebraicNumber` is a root of unity (`alpha^n === 1` for some `n >= 1`).
 *
 * Uses the exact minimal polynomial `mu` of degree `d`: `alpha` is a root of unity iff it
 * is an algebraic unit and `alpha^n === 1` for some `n <= max(6, 2*d^2)` with `phi(n) === d`.
 */
export function isAlgebraicRootOfUnity(alpha: AlgebraicNumber): boolean {
  const mu = algMinimalPolynomial(alpha);
  const d = mu.length - 1;
  // Must be an algebraic integer with constant term +-1 (algebraic unit).
  for (let i = 0; i < d; i++) {
    if (mu[i].denominator !== 1n) return false;
  }
  const c0 = mu[0].numerator;
  if (c0 !== 1n && c0 !== -1n) return false;
  if (d === 1) {
    // x - 1 = 0 or x + 1 = 0
    return true;
  }
  const maxN = Math.max(6, 2 * d * d + 2);
  const dBig = BigInt(d);
  for (let n = 3; n <= maxN; n++) {
    if (eulerPhiBigInt(BigInt(n)) !== dBig) continue;
    const p = algPow(alpha, n);
    if (p.coeffs[0].equals(FRACTION_ONE) && p.coeffs.slice(1).every((c) => c.numerator === 0n)) {
      return true;
    }
  }
  return false;
}

// =============================================================================
// Public Constructor & Wolfram Parity Functions (Rows 31-36)
// =============================================================================

/**
 * Construct an exact {@link AlgebraicNumber} in the number field `Q(theta)` defined by
 * the polynomial `minPoly` (ascending power order `[a0, a1, ..., ad]`).
 *
 * When `coeffs` is omitted:
 * - For degree `d >= 2`, returns the generator `theta` (`[0, 1, 0, ...]`).
 * - For degree `d === 1` (`a0 + a1*x = 0`), returns the rational root `-a0 / a1`.
 *
 * @param minPoly - Defining polynomial coefficients in ascending power order `[a0, a1, ..., ad]`
 * @param coeffs - Optional coordinates `[c0, c1, ...]` in `{1, theta, theta^2, ...}`
 * @returns Normalized {@link AlgebraicNumber}
 * @throws TypeError if `minPoly` (or `coeffs`) is not an array of rational coefficients
 * @throws RangeError if `minPoly` has degree `< 1`
 *
 * @example
 * ```ts
 * // Golden ratio phi = (1 + sqrt(5))/2, root of x^2 - x - 1 = 0:
 * const phi = algebraicNumber([-1, -1, 1]);
 * // 3 + 2*sqrt(2) in Q(sqrt(2)) (x^2 - 2 = 0):
 * const x = algebraicNumber([-2, 0, 1], [3, 2]);
 * ```
 */
export function algebraicNumber(
  minPoly: readonly RationalCoeff[],
  coeffs?: readonly RationalCoeff[]
): AlgebraicNumber {
  if (!Array.isArray(minPoly)) {
    throw new TypeError('algebraicNumber: minPoly must be an array of coefficients');
  }
  const monic = polyMakeMonicQ(
    minPoly.map((c) => coeffToFraction(c, 'algebraicNumber')),
    'algebraicNumber'
  );
  const d = monic.length - 1;
  let rawCoeffs: Fraction[];
  if (coeffs === undefined) {
    if (d === 1) {
      rawCoeffs = [monic[0].neg()];
    } else {
      rawCoeffs = [FRACTION_ZERO, FRACTION_ONE];
    }
  } else {
    if (!Array.isArray(coeffs)) {
      throw new TypeError('algebraicNumber: coeffs must be an array of coefficients');
    }
    rawCoeffs = coeffs.map((c) => coeffToFraction(c, 'algebraicNumber'));
  }
  const reduced = polyModMonic(rawCoeffs, monic);
  return {
    type: 'AlgebraicNumber',
    minPoly: monic,
    coeffs: reduced,
    degree: d,
  };
}

/**
 * Test whether `x` is an algebraic integer (a root of a monic polynomial with integer coefficients).
 *
 * Matches Wolfram Language `AlgebraicIntegerQ[x]`:
 * - For {@link AlgebraicNumber}: `true` iff its monic minimal polynomial over `Q` lies in `Z[x]`.
 * - For `bigint`: always `true`.
 * - For `number`: `true` iff `Number.isInteger(x)`.
 * - For {@link Fraction}: `true` iff `x.denominator === 1n`.
 * - For {@link BigNumber}: `true` iff `x.isFinite() && x.isInteger()`.
 * - For {@link Complex}: `true` iff both `re` and `im` are integers (Gaussian integer).
 *
 * @param x - Value to test
 * @returns `true` if `x` is an algebraic integer, `false` otherwise
 *
 * @example
 * ```ts
 * algebraicIntegerQ(algebraicNumber([-1, -1, 1]));            // true  ((1+sqrt(5))/2)
 * algebraicIntegerQ(algebraicNumber([-2, 0, 1], [0.5, 0.5])); // false ((1+sqrt(2))/2)
 * algebraicIntegerQ(5);                                       // true
 * algebraicIntegerQ(new Fraction(3, 2));                      // false
 * ```
 */
export function algebraicIntegerQ(x: unknown): boolean {
  if (typeof x === 'bigint') return true;
  if (typeof x === 'number') return Number.isInteger(x);
  if (isFraction(x)) return x.denominator === 1n;
  if (isBigNumber(x)) return x.isFinite() && x.isInteger();
  if (isComplex(x)) return Number.isInteger(x.re) && Number.isInteger(x.im);
  if (isAlgebraicNumber(x)) {
    const mu = algMinimalPolynomial(x);
    for (let i = 0; i < mu.length - 1; i++) {
      if (mu[i].denominator !== 1n) return false;
    }
    return true;
  }
  return false;
}

/**
 * Smallest positive integer `m` such that `m * x` is an algebraic integer.
 *
 * Matches Wolfram Language `AlgebraicNumberDenominator[x]`. Computed exactly from the
 * prime factorizations of the denominators of the monic minimal polynomial `mu(x) =
 * x^k + sum_{j=0}^{k-1} (p_j / q_j) x^j` via `v_p(m) = max_{0 <= j < k} ceil(v_p(q_j) / (k - j))`.
 *
 * @param x - {@link AlgebraicNumber}, `number`, `bigint`, or {@link Fraction}
 * @returns Smallest positive `bigint` multiplier `m` such that `m * x` is an algebraic integer
 * @throws TypeError if `x` is not a supported algebraic or rational type
 * @throws RangeError if `x` is a non-finite `number`
 *
 * @example
 * ```ts
 * algebraicNumberDenominator(new Fraction(3, 4));                  // 4n
 * algebraicNumberDenominator(algebraicNumber([-0.5, 0, 1]));       // 2n (sqrt(1/2) -> 2*sqrt(1/2) = sqrt(2))
 * algebraicNumberDenominator(algebraicNumber([-1, -1, 1]));        // 1n (golden ratio)
 * ```
 */
export function algebraicNumberDenominator(x: AlgebraicInput): bigint {
  if (typeof x === 'bigint') return 1n;
  if (isFraction(x)) return x.denominator;
  if (typeof x === 'number') {
    if (!Number.isFinite(x)) {
      throw new RangeError('algebraicNumberDenominator: x must be finite');
    }
    if (Number.isSafeInteger(x)) return 1n;
    return rationalApproximation(x, 0).denominator;
  }
  if (!isAlgebraicNumber(x)) {
    throw new TypeError(
      'algebraicNumberDenominator: expected AlgebraicNumber, number, bigint, or Fraction'
    );
  }

  const mu = algMinimalPolynomial(x);
  const k = mu.length - 1;
  const maxPrimeExp = new Map<bigint, number>();
  for (let j = 0; j < k; j++) {
    const q = mu[j].denominator;
    if (q === 1n) continue;
    const step = k - j;
    for (const [p, e] of factorizeBigInt('algebraicNumberDenominator', q)) {
      const needed = Math.ceil(e / step);
      const prev = maxPrimeExp.get(p) ?? 0;
      if (needed > prev) maxPrimeExp.set(p, needed);
    }
  }
  let m = 1n;
  for (const [p, e] of maxPrimeExp) {
    m *= p ** BigInt(e);
  }
  return m;
}

/**
 * Exact field norm `N_{K/Q}(x)` of an algebraic number (determinant of its multiplication map).
 *
 * Matches Wolfram Language `AlgebraicNumberNorm[x]`. For a rational value in `Q`, returns
 * the value itself as a {@link Fraction}.
 *
 * @param x - {@link AlgebraicNumber}, `number`, `bigint`, or {@link Fraction}
 * @returns Exact rational field norm as a {@link Fraction}
 * @throws TypeError if `x` is not a supported algebraic or rational type
 * @throws RangeError if `x` is a non-finite `number`
 *
 * @example
 * ```ts
 * // N(1 + sqrt(2)) in Q(sqrt(2)) = 1^2 - 2 = -1
 * algebraicNumberNorm(algebraicNumber([-2, 0, 1], [1, 1])); // Fraction(-1, 1)
 * ```
 */
export function algebraicNumberNorm(x: AlgebraicInput): Fraction {
  if (isAlgebraicNumber(x)) {
    return detFractionMatrix(algMultiplicationMatrix(x));
  }
  return coeffToFraction(x, 'algebraicNumberNorm');
}

/**
 * Exact field trace `Tr_{K/Q}(x)` of an algebraic number (trace of its multiplication map).
 *
 * Matches Wolfram Language `AlgebraicNumberTrace[x]`. For a rational value in `Q`, returns
 * the value itself as a {@link Fraction}.
 *
 * @param x - {@link AlgebraicNumber}, `number`, `bigint`, or {@link Fraction}
 * @returns Exact rational field trace as a {@link Fraction}
 * @throws TypeError if `x` is not a supported algebraic or rational type
 * @throws RangeError if `x` is a non-finite `number`
 *
 * @example
 * ```ts
 * // Tr(3 + 2*sqrt(2)) in Q(sqrt(2)) = 6
 * algebraicNumberTrace(algebraicNumber([-2, 0, 1], [3, 2])); // Fraction(6, 1)
 * ```
 */
export function algebraicNumberTrace(x: AlgebraicInput): Fraction {
  if (isAlgebraicNumber(x)) {
    const mat = algMultiplicationMatrix(x);
    let tr = FRACTION_ZERO;
    for (let i = 0; i < x.degree; i++) {
      tr = tr.add(mat[i][i]);
    }
    return tr;
  }
  return coeffToFraction(x, 'algebraicNumberTrace');
}

/** Format an ascending `Fraction[]` polynomial in `variable`. */
function formatPolynomialQ(coeffs: readonly Fraction[], variable: string): string {
  const trimmed = polyTrimQ(coeffs);
  if (trimmed.length === 0) return '0';
  const parts: string[] = [];
  for (let i = 0; i < trimmed.length; i++) {
    const c = trimmed[i];
    if (c.numerator === 0n) continue;
    const neg = c.numerator < 0n;
    const absC = neg ? c.neg() : c;
    const coeffStr =
      absC.denominator === 1n ? absC.numerator.toString() : `${absC.numerator}/${absC.denominator}`;
    let term: string;
    if (i === 0) {
      term = coeffStr;
    } else {
      const varPow = i === 1 ? variable : `${variable}^${i}`;
      term = absC.equals(FRACTION_ONE) ? varPow : `${coeffStr}*${varPow}`;
    }
    if (parts.length === 0) {
      parts.push(neg ? `-${term}` : term);
    } else {
      parts.push(neg ? ` - ${term}` : ` + ${term}`);
    }
  }
  return parts.join('');
}

/**
 * Polynomial representation of an algebraic number in the power basis of its generator.
 *
 * Matches Wolfram Language `AlgebraicNumberPolynomial[a, x]`:
 * - When `variable` is omitted, returns the trimmed ascending coefficient list `Fraction[]`
 *   (`[0]` for zero).
 * - When `variable` (e.g. `'x'`) is provided, returns the formatted polynomial expression string.
 *
 * @param x - {@link AlgebraicNumber}, `number`, `bigint`, or {@link Fraction}
 * @param variable - Optional variable name to render as a polynomial expression string
 * @returns Ascending `Fraction[]` coefficients or formatted string when `variable` is given
 * @throws TypeError if `x` is not a supported type or `variable` is not a string
 *
 * @example
 * ```ts
 * algebraicNumberPolynomial(algebraicNumber([-2, 0, 1], [3, 2]));      // [Fraction(3), Fraction(2)]
 * algebraicNumberPolynomial(algebraicNumber([-2, 0, 1], [3, 2]), 'x'); // '3 + 2*x'
 * ```
 */
export function algebraicNumberPolynomial(x: AlgebraicInput): Fraction[];
export function algebraicNumberPolynomial(x: AlgebraicInput, variable: string): string;
export function algebraicNumberPolynomial(
  x: AlgebraicInput,
  variable?: string
): Fraction[] | string {
  const coeffs: Fraction[] = isAlgebraicNumber(x)
    ? polyTrimQ(x.coeffs)
    : polyTrimQ([coeffToFraction(x, 'algebraicNumberPolynomial')]);
  const normalized = coeffs.length === 0 ? [FRACTION_ZERO] : coeffs;
  if (variable !== undefined) {
    if (typeof variable !== 'string' || variable.length === 0) {
      throw new TypeError('algebraicNumberPolynomial: variable must be a non-empty string');
    }
    return formatPolynomialQ(normalized, variable);
  }
  return normalized;
}

/**
 * Test whether `x` is an algebraic unit (an algebraic integer whose reciprocal is also
 * an algebraic integer, equivalently an algebraic integer of norm `±1`).
 *
 * Matches Wolfram Language `AlgebraicUnitQ[x]`.
 *
 * @param x - Value to test
 * @returns `true` if `x` is an algebraic unit, `false` otherwise
 *
 * @example
 * ```ts
 * algebraicUnitQ(algebraicNumber([-1, -1, 1]));      // true  ((1+sqrt(5))/2)
 * algebraicUnitQ(algebraicNumber([-2, 0, 1], [1, 1])); // true  (1+sqrt(2))
 * algebraicUnitQ(algebraicNumber([-2, 0, 1]));       // false (sqrt(2), norm -2)
 * algebraicUnitQ(-1);                                // true
 * algebraicUnitQ(2);                                 // false
 * ```
 */
export function algebraicUnitQ(x: unknown): boolean {
  if (typeof x === 'bigint') return x === 1n || x === -1n;
  if (typeof x === 'number') return x === 1 || x === -1;
  if (isFraction(x)) {
    return x.denominator === 1n && (x.numerator === 1n || x.numerator === -1n);
  }
  if (isBigNumber(x)) {
    return x.isFinite() && (x.equals(1) || x.equals(-1));
  }
  if (isComplex(x)) {
    return Number.isInteger(x.re) && Number.isInteger(x.im) && x.re * x.re + x.im * x.im === 1;
  }
  if (isAlgebraicNumber(x)) {
    const mu = algMinimalPolynomial(x);
    for (let i = 0; i < mu.length - 1; i++) {
      if (mu[i].denominator !== 1n) return false;
    }
    const c0 = mu[0].numerator;
    return c0 === 1n || c0 === -1n;
  }
  return false;
}
