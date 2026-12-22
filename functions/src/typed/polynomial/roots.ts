/**
 * Polynomial root finding (any degree, complex output), monic polynomial
 * construction from roots or matrices, and the polynomial eigenvalue problem.
 *
 * Coefficient-order conventions:
 * - {@link polyroots} and {@link polyfromroots} use **ascending** power order
 *   (`c[0] + c[1]*x + ... + c[n]*x^n`), matching `numpy.polynomial.polynomial`
 *   and Mathcad `polyroots`.
 * - {@link roots} and {@link poly} use **descending** power order
 *   (`p[0]*x^n + ... + p[n]`), matching `numpy.roots` / `numpy.poly` and
 *   MATLAB `roots` / `poly`.
 * - {@link polyeig} solves `(A_0 + λ A_1 + ... + λ^p A_p) x = 0` in ascending
 *   matrix-power order, matching MATLAB `polyeig(A0, A1, ..., Ap)`.
 *
 * @packageDocumentation
 */

import { Complex } from '@danielsimonjr/mathts-core';
import { notSquareError } from '@danielsimonjr/mathts-core/internal';
import { eig, eigvals, lstsq, svd } from '@danielsimonjr/mathts-matrix';
import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import { assertAllocSize } from '../../shared/limits.js';
import { MAX_POLYNOMIAL_DEGREE } from './size-limits.js';
import {
  assertAllComplexFinite,
  assertAllFinite,
  cleanZero,
  complexDiv,
  convolveComplex,
  convolveReal,
  evalAscendingComplex,
  makeComplex,
  readScalarVector,
  type ComplexPair,
  type ScalarVectorInput,
} from './helpers.js';

/** Result of the polynomial eigenvalue problem {@link polyeig}. */
export interface PolyEigResult {
  /** Eigenvalues `λ_j` (may be complex, or `Complex(Infinity, 0)` for singular leading matrix). */
  values: Complex[];
  /** Unit-norm complex eigenvectors `vectors[j]` corresponding to `values[j]`. */
  vectors: Complex[][];
  /** Tisseur eigenvalue condition number estimates `conditionNumbers[j]`. */
  conditionNumbers: number[];
}

/** Complex square root with non-negative real part. */
function complexSqrt(re: number, im: number): ComplexPair {
  const r = Math.hypot(re, im);
  if (r === 0) return { re: 0, im: 0 };
  if (re >= 0) {
    const u = Math.sqrt(0.5 * (r + re));
    return { re: u, im: im / (2 * u) };
  }
  const v = Math.sqrt(0.5 * (r - re));
  return { re: Math.abs(im) / (2 * v), im: im < 0 ? -v : v };
}

/** Safeguarded complex Newton polish on an ascending polynomial. */
function polishRoot(
  coeffs: readonly ComplexPair[],
  initialRe: number,
  initialIm: number,
  allReal: boolean
): ComplexPair {
  let zr = initialRe;
  let zi = initialIm;
  let cur = evalAscendingComplex(coeffs, zr, zi);
  let curErr = Math.hypot(cur.valRe, cur.valIm);

  for (let iter = 0; iter < 12; iter++) {
    if (curErr <= 4 * Number.EPSILON * cur.scale) break;
    const derMag = Math.hypot(cur.derRe, cur.derIm);
    if (derMag === 0 || !Number.isFinite(derMag)) break;
    const step = complexDiv(cur.valRe, cur.valIm, cur.derRe, cur.derIm);
    if (!Number.isFinite(step.re) || !Number.isFinite(step.im)) break;
    const nr = zr - step.re;
    const ni = zi - step.im;
    const next = evalAscendingComplex(coeffs, nr, ni);
    const nextErr = Math.hypot(next.valRe, next.valIm);
    if (!(nextErr < curErr)) break;
    zr = nr;
    zi = ni;
    cur = next;
    curErr = nextErr;
    if (Math.hypot(step.re, step.im) <= Number.EPSILON * Math.hypot(zr, zi)) break;
  }

  // Snap negligible imaginary noise on real-coefficient polynomials when the real projection
  // does not worsen the residual beyond rounding noise.
  if (allReal && zi !== 0 && Math.abs(zi) <= 1e-13 * Math.max(1, Math.abs(zr))) {
    const realEval = evalAscendingComplex(coeffs, zr, 0);
    const realErr = Math.hypot(realEval.valRe, realEval.valIm);
    if (realErr <= Math.max(curErr * 2, 64 * Number.EPSILON * realEval.scale)) {
      zi = 0;
    }
  }

  return { re: cleanZero(zr), im: cleanZero(zi) };
}

/** Aberth-Ehrlich simultaneous root finder for complex-coefficient polynomials of degree >= 3. */
function aberthEhrlichRoots(active: readonly ComplexPair[]): ComplexPair[] {
  const d = active.length - 1;
  const lead = active[d];
  // Normalize to monic polynomial in ascending order.
  const monic: ComplexPair[] = new Array(d + 1);
  for (let k = 0; k < d; k++) {
    monic[k] = complexDiv(active[k].re, active[k].im, lead.re, lead.im);
  }
  monic[d] = { re: 1, im: 0 };

  // Estimate initial circle radius from Cauchy bound and geometric mean.
  let maxCoeff = 0;
  for (let k = 0; k < d; k++) {
    maxCoeff = Math.max(maxCoeff, Math.hypot(monic[k].re, monic[k].im));
  }
  const c0Mod = Math.hypot(monic[0].re, monic[0].im);
  const geomR = c0Mod > 0 ? Math.pow(c0Mod, 1 / d) : 1;
  const radius = Math.min(1 + maxCoeff, Math.max(1e-3, Number.isFinite(geomR) ? geomR : 1));

  // Asymmetric initial placement avoids saddle-point stagnation.
  const zs: ComplexPair[] = Array.from({ length: d }, (_, k) => {
    const angle = (2 * Math.PI * k) / d + 0.1234567;
    return { re: radius * Math.cos(angle), im: radius * Math.sin(angle) };
  });

  const converged = new Array<boolean>(d).fill(false);
  for (let iter = 0; iter < 500; iter++) {
    let remaining = 0;
    for (let k = 0; k < d; k++) {
      if (converged[k]) continue;
      const z = zs[k];
      const ev = evalAscendingComplex(monic, z.re, z.im);
      const valMag = Math.hypot(ev.valRe, ev.valIm);
      if (valMag <= 8 * Number.EPSILON * ev.scale) {
        converged[k] = true;
        continue;
      }
      const derMag = Math.hypot(ev.derRe, ev.derIm);
      if (derMag === 0) {
        // Nudge slightly away from a critical point.
        zs[k] = { re: z.re + 1e-7 * (k + 1), im: z.im + 1e-7 * (d - k) };
        remaining++;
        continue;
      }
      const w = complexDiv(ev.valRe, ev.valIm, ev.derRe, ev.derIm);
      let sumRe = 0;
      let sumIm = 0;
      for (let j = 0; j < d; j++) {
        if (j === k) continue;
        const dr = z.re - zs[j].re;
        const di = z.im - zs[j].im;
        const denom = dr * dr + di * di;
        if (denom > 0) {
          sumRe += dr / denom;
          sumIm -= di / denom;
        }
      }
      // delta = w / (1 - w * sum)
      const prodRe = w.re * sumRe - w.im * sumIm;
      const prodIm = w.re * sumIm + w.im * sumRe;
      const denRe = 1 - prodRe;
      const denIm = -prodIm;
      const delta = Math.hypot(denRe, denIm) > 0 ? complexDiv(w.re, w.im, denRe, denIm) : w;
      zs[k] = { re: z.re - delta.re, im: z.im - delta.im };
      if (Math.hypot(delta.re, delta.im) <= 1e-14 * Math.max(1, Math.hypot(zs[k].re, zs[k].im))) {
        converged[k] = true;
      } else {
        remaining++;
      }
    }
    if (remaining === 0) break;
  }

  return zs.map((z) => polishRoot(active, z.re, z.im, false));
}

/** Core ascending-coefficient root finder returning un-sorted complex pairs. */
function findAscendingRoots(
  fn: string,
  rawValues: readonly ComplexPair[],
  allReal: boolean
): ComplexPair[] {
  assertAllComplexFinite(fn, rawValues);

  // Strip trailing (highest-degree) zero coefficients.
  let end = rawValues.length - 1;
  while (end >= 0 && rawValues[end].re === 0 && rawValues[end].im === 0) {
    end--;
  }
  if (end <= 0) return [];

  if (end > MAX_POLYNOMIAL_DEGREE) {
    throw new RangeError(
      `${fn}: polynomial degree ${end} exceeds maximum supported degree ${MAX_POLYNOMIAL_DEGREE}`
    );
  }

  // Strip leading (constant-end) zero coefficients — exact roots at 0.
  let zeroCount = 0;
  while (zeroCount < end && rawValues[zeroCount].re === 0 && rawValues[zeroCount].im === 0) {
    zeroCount++;
  }

  const active = rawValues.slice(zeroCount, end + 1);
  const d = active.length - 1;
  const found: ComplexPair[] = [];

  if (d === 1) {
    const r = complexDiv(-active[0].re, -active[0].im, active[1].re, active[1].im);
    found.push({ re: cleanZero(r.re), im: cleanZero(r.im) });
  } else if (d === 2) {
    if (allReal) {
      const s = Math.max(Math.abs(active[0].re), Math.abs(active[1].re), Math.abs(active[2].re));
      const c = active[0].re / s;
      const b = active[1].re / s;
      const a = active[2].re / s;
      const disc = b * b - 4 * a * c;
      if (disc >= 0) {
        const sqrtD = Math.sqrt(disc);
        const q = -0.5 * (b + (b >= 0 ? sqrtD : -sqrtD));
        const r1 = q / a;
        const r2 = q !== 0 ? c / q : 0;
        found.push({ re: cleanZero(r1), im: 0 }, { re: cleanZero(r2), im: 0 });
      } else {
        const re = -b / (2 * a);
        const im = Math.sqrt(-disc) / (2 * a);
        found.push(
          { re: cleanZero(re), im: cleanZero(-im) },
          { re: cleanZero(re), im: cleanZero(im) }
        );
      }
    } else {
      const a = active[2];
      const b = active[1];
      const c = active[0];
      // disc = b^2 - 4ac
      const b2Re = b.re * b.re - b.im * b.im;
      const b2Im = 2 * b.re * b.im;
      const acRe = a.re * c.re - a.im * c.im;
      const acIm = a.re * c.im + a.im * c.re;
      const sqrtD = complexSqrt(b2Re - 4 * acRe, b2Im - 4 * acIm);
      // Choose sign so Re(conj(b) * sqrtD) >= 0 to prevent cancellation.
      const sign = b.re * sqrtD.re + b.im * sqrtD.im >= 0 ? 1 : -1;
      const qRe = -0.5 * (b.re + sign * sqrtD.re);
      const qIm = -0.5 * (b.im + sign * sqrtD.im);
      const r1 = complexDiv(qRe, qIm, a.re, a.im);
      const r2 = Math.hypot(qRe, qIm) > 0 ? complexDiv(c.re, c.im, qRe, qIm) : { re: 0, im: 0 };
      found.push(
        { re: cleanZero(r1.re), im: cleanZero(r1.im) },
        { re: cleanZero(r2.re), im: cleanZero(r2.im) }
      );
    }
  } else if (d >= 3) {
    if (allReal) {
      // Geometric root-radius scaling stabilizes companion matrices whose coefficients
      // span many orders of magnitude (e.g. 1e200*x^4 - 1e-200).
      const ratio = Math.abs(active[0].re) / Math.abs(active[d].re);
      let scaleR = ratio > 0 ? Math.pow(ratio, 1 / d) : 1;
      if (!Number.isFinite(scaleR) || scaleR === 0) scaleR = 1;

      const buildCompanion = (r: number): number[][] | null => {
        const scaled = new Array<number>(d + 1);
        let rp = 1;
        for (let k = 0; k <= d; k++) {
          scaled[k] = active[k].re * rp;
          if (!Number.isFinite(scaled[k])) return null;
          if (k < d) rp *= r;
        }
        const lead = scaled[d];
        if (!Number.isFinite(lead) || lead === 0) return null;
        const C: number[][] = Array.from({ length: d }, () => new Array<number>(d).fill(0));
        for (let i = 1; i < d; i++) C[i][i - 1] = 1;
        for (let i = 0; i < d; i++) {
          const entry = -scaled[i] / lead;
          if (!Number.isFinite(entry)) return null;
          C[i][d - 1] = entry;
        }
        return C;
      };

      let C = buildCompanion(scaleR);
      if (!C) {
        scaleR = 1;
        C = buildCompanion(1);
      }
      if (!C) {
        throw new RangeError(`${fn}: polynomial coefficients overflow floating-point range`);
      }

      const evs = eigvals(C);
      for (const ev of evs) {
        found.push(polishRoot(active, ev.re * scaleR, ev.im * scaleR, true));
      }
    } else {
      found.push(...aberthEhrlichRoots(active));
    }
  }

  for (let i = 0; i < zeroCount; i++) {
    found.push({ re: 0, im: 0 });
  }
  return found;
}

/**
 * Compute all real and complex roots of a polynomial in **ascending** power order
 * (`c[0] + c[1]*x + ... + c[n]*x^n`), matching `numpy.polynomial.polynomial.polyroots`
 * and Mathcad `polyroots`.
 *
 * Uses closed-form formulas for degree `<= 2`, geometric scaling + balanced companion
 * matrix eigenvalues (`eigvals`) + safeguarded complex Newton polish for real
 * polynomials of degree `>= 3`, and Aberth-Ehrlich simultaneous iteration for complex
 * coefficients. Exact zero roots are deflated analytically.
 *
 * Roots are sorted ascending by real part, breaking ties by imaginary part (matching
 * `numpy.polynomial.polynomial.polyroots`).
 *
 * @param c - Polynomial coefficients in **ascending** power order (real or Complex)
 * @returns Array of `Complex` roots (length equal to the effective degree)
 *
 * @example
 * ```typescript
 * polyroots([1, 0, 1]); // [0 - i, 0 + i]
 * polyroots([-6, 11, -6, 1]); // [1, 2, 3] (as Complex)
 * ```
 */
export function polyroots(c: ScalarVectorInput): Complex[] {
  const { values, allReal } = readScalarVector('polyroots', c);
  const raw = findAscendingRoots('polyroots', values, allReal);
  raw.sort((a, b) => (a.re !== b.re ? a.re - b.re : a.im - b.im));
  return raw.map((r) => makeComplex(r.re, r.im));
}

/**
 * Compute all real and complex roots of a polynomial in **descending** power order
 * (`p[0]*x^n + p[1]*x^(n-1) + ... + p[n]`), matching `numpy.roots` and MATLAB `roots`.
 *
 * Uses closed-form formulas for degree `<= 2`, geometric scaling + balanced companion
 * matrix eigenvalues (`eigvals`) + safeguarded complex Newton polish for real
 * polynomials of degree `>= 3`, and Aberth-Ehrlich simultaneous iteration for complex
 * coefficients. Exact zero roots (trailing zeros in descending order) are deflated
 * analytically.
 *
 * Roots are sorted by descending magnitude (matching MATLAB / NumPy ordering conventions;
 * trailing zero roots appear last).
 *
 * @param p - Polynomial coefficients in **descending** power order (real or Complex)
 * @returns Array of `Complex` roots (length equal to the effective degree)
 *
 * @example
 * ```typescript
 * roots([1, 0, 1]); // [0 + i, 0 - i]
 * roots([1, -6, 11, -6]); // [3, 2, 1] (as Complex)
 * ```
 */
export function roots(p: ScalarVectorInput): Complex[] {
  const { values, allReal } = readScalarVector('roots', p);
  const ascending = values.slice().reverse();
  const raw = findAscendingRoots('roots', ascending, allReal);
  raw.sort((a, b) => {
    const ma = Math.hypot(a.re, a.im);
    const mb = Math.hypot(b.re, b.im);
    if (mb !== ma) return mb - ma;
    if (b.re !== a.re) return b.re - a.re;
    return b.im - a.im;
  });
  return raw.map((r) => makeComplex(r.re, r.im));
}

/** Balanced binary-tree product of `(x - r_k)` in ascending order (real path). */
function productRealAscending(fn: string, rs: readonly number[], lo: number, hi: number): number[] {
  const len = hi - lo;
  if (len === 0) return [1];
  if (len === 1) return [cleanZero(-rs[lo]), 1];
  const mid = lo + (len >> 1);
  return convolveReal(
    fn,
    productRealAscending(fn, rs, lo, mid),
    productRealAscending(fn, rs, mid, hi)
  );
}

/** Balanced binary-tree product of `(x - r_k)` in ascending order (complex path). */
function productComplexAscending(
  fn: string,
  rs: readonly ComplexPair[],
  lo: number,
  hi: number
): ComplexPair[] {
  const len = hi - lo;
  if (len === 0) return [{ re: 1, im: 0 }];
  if (len === 1)
    return [
      { re: cleanZero(-rs[lo].re), im: cleanZero(-rs[lo].im) },
      { re: 1, im: 0 },
    ];
  const mid = lo + (len >> 1);
  return convolveComplex(
    fn,
    productComplexAscending(fn, rs, lo, mid),
    productComplexAscending(fn, rs, mid, hi)
  );
}

/** Build monic ascending polynomial from complex/real pairs, collapsing conjugate-closed products to real. */
function monicFromPairsAscending(
  fn: string,
  values: readonly ComplexPair[],
  allReal: boolean
): number[] | Complex[] {
  if (values.length > MAX_POLYNOMIAL_DEGREE) {
    throw new RangeError(
      `${fn}: root count ${values.length} exceeds maximum supported degree ${MAX_POLYNOMIAL_DEGREE}`
    );
  }
  if (values.length === 0) return [1];

  if (allReal) {
    const reals = values.map((v) => v.re);
    return productRealAscending(fn, reals, 0, reals.length).map(cleanZero);
  }

  const prod = productComplexAscending(fn, values, 0, values.length);
  let maxMag = 0;
  for (const c of prod) {
    const m = Math.hypot(c.re, c.im);
    if (m > maxMag) maxMag = m;
  }
  const imagTol = 1e-12 * Math.max(1, maxMag);
  const effectivelyReal = prod.every((c) => Math.abs(c.im) <= imagTol);
  if (effectivelyReal) {
    return prod.map((c) => cleanZero(c.re));
  }
  return prod.map((c) => makeComplex(c.re, c.im));
}

/**
 * Construct the monic polynomial `p(x) = (x - r_0)(x - r_1)...(x - r_{n-1})` in
 * **ascending** power order (`c[0] + c[1]*x + ... + x^n`), matching
 * `numpy.polynomial.polynomial.polyfromroots`.
 *
 * Returns real `number[]` when all roots are real or appear in complex-conjugate
 * pairs (within `1e-12` relative tolerance), and `Complex[]` otherwise.
 *
 * @param rootValues - Vector of roots (real numbers or `Complex`)
 * @returns Monic polynomial coefficients in **ascending** power order
 *
 * @example
 * ```typescript
 * polyfromroots([1, 2]); // [2, -3, 1] => (x - 1)(x - 2) = 2 - 3x + x^2
 * polyfromroots([]); // [1]
 * ```
 */
export function polyfromroots(rootValues: readonly number[] | Float64Array): number[];
export function polyfromroots(rootValues: ScalarVectorInput): number[] | Complex[];
export function polyfromroots(rootValues: ScalarVectorInput): number[] | Complex[] {
  const { values, allReal } = readScalarVector('polyfromroots', rootValues);
  return monicFromPairsAscending('polyfromroots', values, allReal);
}

/** Detect whether an input is a 2D matrix (nested array or 2D Matrix object). */
function extract2DSquareMatrix(input: unknown): number[][] | null {
  if (Array.isArray(input) && input.length > 0 && Array.isArray(input[0])) {
    const rows = input.length;
    const cols = input[0].length;
    if (rows !== cols) {
      throw notSquareError('poly: 2D input must be a square matrix');
    }
    const mat: number[][] = new Array(rows);
    for (let i = 0; i < rows; i++) {
      const row: unknown = input[i];
      if (!Array.isArray(row) || row.length !== cols) {
        throw new TypeError('poly: 2D matrix input must be rectangular');
      }
      const r = new Array<number>(cols);
      for (let j = 0; j < cols; j++) {
        const v: unknown = row[j];
        if (typeof v !== 'number') {
          throw new TypeError(`poly: expected numeric matrix entry at [${i}][${j}]`);
        }
        r[j] = v;
      }
      mat[i] = r;
    }
    return mat;
  }
  if (
    typeof input === 'object' &&
    input !== null &&
    'toArray' in input &&
    typeof input.toArray === 'function'
  ) {
    if ('size' in input) {
      const sizeVal: unknown = typeof input.size === 'function' ? input.size() : input.size;
      if (Array.isArray(sizeVal)) {
        if (sizeVal.length === 1) return null;
        if (sizeVal.length === 2) {
          const rows = sizeVal[0];
          const cols = sizeVal[1];
          if (typeof rows === 'number' && typeof cols === 'number') {
            if (rows !== cols) {
              throw notSquareError('poly: 2D Matrix input must be square');
            }
            return nativeMatrixRows(input as NativeMatrixInput<readonly number[][]>).map((r) =>
              r.slice()
            );
          }
        }
      }
    }
    if (
      'rows' in input &&
      'cols' in input &&
      typeof input.rows === 'number' &&
      typeof input.cols === 'number'
    ) {
      if (input.rows !== input.cols) {
        throw notSquareError('poly: 2D Matrix input must be square');
      }
      return nativeMatrixRows(input as NativeMatrixInput<readonly number[][]>).map((r) =>
        r.slice()
      );
    }
  }
  return null;
}

/**
 * Construct the monic polynomial in **descending** power order (`[1, c_{n-1}, ..., c_0]`)
 * from either a vector of roots or a square matrix, matching `numpy.poly` and MATLAB `poly`.
 *
 * - For a 1D vector of roots `r`: returns coefficients of `(x - r_0)...(x - r_{n-1})`
 *   in descending order (real `number[]` when roots are real or conjugate-closed,
 *   `Complex[]` otherwise). Empty vector `[]` returns `[1]`.
 * - For a 2D square matrix `A`: returns the characteristic polynomial `det(x*I - A)`
 *   in descending order, computed from the eigenvalues of `A` (`eigvals(A)`).
 *
 * @param seqOrMatrix - 1D vector of roots (real or `Complex`) or 2D square matrix
 * @returns Monic polynomial coefficients in **descending** power order
 *
 * @example
 * ```typescript
 * poly([1, 2]); // [1, -3, 2] => x^2 - 3x + 2
 * poly([[2, 1], [1, 2]]); // [1, -4, 3] => det(xI - A) = x^2 - 4x + 3
 * ```
 */
export function poly(seqOrMatrix: readonly number[] | Float64Array): number[];
export function poly(seqOrMatrix: NativeMatrixInput<readonly number[][]>): number[];
export function poly(
  seqOrMatrix: ScalarVectorInput | NativeMatrixInput<readonly number[][]>
): number[] | Complex[];
export function poly(
  seqOrMatrix: ScalarVectorInput | NativeMatrixInput<readonly number[][]>
): number[] | Complex[] {
  const mat = extract2DSquareMatrix(seqOrMatrix);
  if (mat !== null) {
    const n = mat.length;
    if (n === 0) return [1];
    if (n > MAX_POLYNOMIAL_DEGREE) {
      throw new RangeError(
        `poly: matrix dimension ${n} exceeds maximum supported degree ${MAX_POLYNOMIAL_DEGREE}`
      );
    }
    for (let i = 0; i < n; i++) {
      assertAllFinite('poly', mat[i]);
    }
    const evs = eigvals(mat);
    const asc = monicFromPairsAscending('poly', evs, false);
    // Eigenvalues of a real matrix are always conjugate-closed, so result is real.
    const reals = asc.map((c) => (typeof c === 'number' ? c : cleanZero(c.re)));
    return reals.reverse();
  }

  const { values, allReal } = readScalarVector('poly', seqOrMatrix);
  const asc = monicFromPairsAscending('poly', values, allReal);
  return asc.slice().reverse();
}

// =============================================================================
// Polynomial Eigenvalue Problem: polyeig(A0, A1, ..., Ap)
// =============================================================================

/** Spectral 2-norm (largest singular value) of a real matrix. */
function matrix2Norm(A: readonly (readonly number[])[]): number {
  const s = svd(A.map((r) => r.slice())).S;
  return s.length > 0 ? s[0] : 0;
}

/** Check whether an `n × n` real matrix is numerically nonsingular via SVD. */
function isNonsingularMatrix(A: readonly (readonly number[])[]): boolean {
  const n = A.length;
  if (n === 0) return true;
  const s = svd(A.map((r) => r.slice())).S;
  if (s.length < n || s[0] === 0) return false;
  return s[n - 1] > 1e-12 * Math.max(1, n) * s[0];
}

/** Binomial coefficient C(n, k) for small non-negative integers. */
function binom(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let res = 1;
  const kk = Math.min(k, n - k);
  for (let i = 1; i <= kk; i++) {
    res = (res * (n - kk + i)) / i;
  }
  return res;
}

/**
 * Evaluate complex matrix polynomial `P(λ) = sum_{k=0}^p λ^k A_k` and its
 * derivative `P'(λ) = sum_{k=1}^p k λ^{k-1} A_k`.
 */
function evalMatrixPoly(
  mats: readonly (readonly (readonly number[])[])[],
  lamRe: number,
  lamIm: number
): { pRe: number[][]; pIm: number[][]; dpRe: number[][]; dpIm: number[][] } {
  const p = mats.length - 1;
  const n = mats[0].length;
  const pRe = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const pIm = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const dpRe = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const dpIm = Array.from({ length: n }, () => new Array<number>(n).fill(0));

  for (let k = p; k >= 0; k--) {
    const Ak = mats[k];
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        // dp = dp * lam + p
        const ndr = dpRe[i][j] * lamRe - dpIm[i][j] * lamIm + pRe[i][j];
        const ndi = dpRe[i][j] * lamIm + dpIm[i][j] * lamRe + pIm[i][j];
        dpRe[i][j] = ndr;
        dpIm[i][j] = ndi;
        // p = p * lam + Ak
        const npr = pRe[i][j] * lamRe - pIm[i][j] * lamIm + Ak[i][j];
        const npi = pRe[i][j] * lamIm + pIm[i][j] * lamRe;
        pRe[i][j] = npr;
        pIm[i][j] = npi;
      }
    }
  }
  return { pRe, pIm, dpRe, dpIm };
}

/** Compute a unit-norm left null vector `y` (`y^H M ≈ 0`) via 2n × 2n real SVD of `M^H`. */
function leftNullVector(
  mRe: readonly (readonly number[])[],
  mIm: readonly (readonly number[])[]
): ComplexPair[] {
  const n = mRe.length;
  // Build 2n x 2n realification of M^H:
  // (M^H)_{ij} = mRe[j][i] - i * mIm[j][i]
  // Realification [[Re, -Im], [Im, Re]] maps [y_r; y_i] -> [Re(M^H y); Im(M^H y)].
  const R = Array.from({ length: 2 * n }, () => new Array<number>(2 * n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const a = mRe[j][i];
      const b = -mIm[j][i];
      R[i][j] = a;
      R[i][j + n] = -b;
      R[i + n][j] = b;
      R[i + n][j + n] = a;
    }
  }
  const { V } = svd(R, { fullMatrices: true });
  const lastCol = 2 * n - 1;
  const y: ComplexPair[] = new Array(n);
  let normSq = 0;
  for (let i = 0; i < n; i++) {
    const re = V[i][lastCol];
    const im = V[i + n][lastCol];
    y[i] = { re, im };
    normSq += re * re + im * im;
  }
  const norm = Math.sqrt(normSq);
  if (norm > 0) {
    for (let i = 0; i < n; i++) {
      y[i].re /= norm;
      y[i].im /= norm;
    }
  }
  return y;
}

/** Solve the regular companion linearization assuming `mats[p]` is nonsingular. */
function solveRegularCompanion(mats: readonly (readonly (readonly number[])[])[]): {
  values: ComplexPair[];
  vectors: ComplexPair[][];
} {
  const p = mats.length - 1;
  const n = mats[0].length;
  const dim = p * n;
  const Ap = mats[p].map((r) => r.slice());

  // Build block companion M = C1^{-1} C0 of size (p*n) x (p*n).
  const M: number[][] = Array.from({ length: dim }, () => new Array<number>(dim).fill(0));
  for (let i = 0; i < (p - 1) * n; i++) {
    M[i][i + n] = 1;
  }
  for (let k = 0; k < p; k++) {
    const negAk = mats[k].map((row) => row.map((v) => -v));
    const Bk = lstsq(Ap, negAk);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        M[(p - 1) * n + i][k * n + j] = Bk[i][j];
      }
    }
  }

  const res = eig(M, { computeVectors: true });
  const values: ComplexPair[] = res.values.map((v) => ({
    re: cleanZero(v.re),
    im: cleanZero(v.im),
  }));
  const vectors: ComplexPair[][] = new Array(dim);

  for (let k = 0; k < dim; k++) {
    const lam = values[k];
    const vr = res.vectors[k];
    const vi = res.vectorsIm[k];
    // Extract the best-conditioned n-block of the companion eigenvector z = [x; λx; ...; λ^{p-1}x].
    const blockIdx = Math.hypot(lam.re, lam.im) > 1 ? p - 1 : 0;
    const offset = blockIdx * n;
    let vec: ComplexPair[] = new Array(n);
    let normSq = 0;
    for (let i = 0; i < n; i++) {
      const re = vr[offset + i];
      const im = vi[offset + i];
      vec[i] = { re, im };
      normSq += re * re + im * im;
    }
    // Fallback to any block with largest norm if the chosen block vanished.
    if (normSq < 1e-24 && p > 1) {
      let bestBlock = 0;
      let bestNorm = -1;
      for (let b = 0; b < p; b++) {
        let bn = 0;
        for (let i = 0; i < n; i++) {
          bn += vr[b * n + i] ** 2 + vi[b * n + i] ** 2;
        }
        if (bn > bestNorm) {
          bestNorm = bn;
          bestBlock = b;
        }
      }
      normSq = bestNorm;
      vec = Array.from({ length: n }, (_, i) => ({
        re: vr[bestBlock * n + i],
        im: vi[bestBlock * n + i],
      }));
    }
    const norm = Math.sqrt(normSq);
    if (norm > 0) {
      for (let i = 0; i < n; i++) {
        vec[i].re = cleanZero(vec[i].re / norm);
        vec[i].im = cleanZero(vec[i].im / norm);
      }
    }
    vectors[k] = vec;
  }

  return { values, vectors };
}

/**
 * Solve the polynomial eigenvalue problem following MATLAB `polyeig(A0, A1, ..., Ap)`:
 *
 * ```
 * (A_0 + λ A_1 + λ^2 A_2 + ... + λ^p A_p) x = 0
 * ```
 *
 * Matrices are ordered in **ascending** powers of `λ` (`A_0` first, `A_p` last).
 * Accepts either variadic matrices `polyeig(A0, A1, ..., Ap)` or a single array of
 * matrices `polyeig([A0, A1, ..., Ap])`.
 *
 * Handles regular matrix polynomials with nonsingular `A_p`, singular `A_p` (yielding
 * infinite eigenvalues via reciprocal reversal), and both `A_0` and `A_p` singular
 * (via Möbius shift).
 *
 * @param matrices - Two or more `n × n` real matrices `[A0, A1, ..., Ap]` (or variadic args)
 * @returns `{ values, vectors, conditionNumbers }` with `p * n` eigenpairs
 *
 * @example
 * ```typescript
 * // Quadratic eigenvalue problem (K + λ C + λ^2 M) x = 0
 * const { values, vectors } = polyeig(K, C, M);
 * ```
 */
export function polyeig(
  ...matrices:
    [readonly NativeMatrixInput<readonly number[][]>[]] | NativeMatrixInput<readonly number[][]>[]
): PolyEigResult {
  let rawList: readonly NativeMatrixInput<readonly number[][]>[];
  if (
    matrices.length === 1 &&
    Array.isArray(matrices[0]) &&
    matrices[0].length > 0 &&
    (Array.isArray((matrices[0] as readonly unknown[])[0]) ||
      (typeof (matrices[0] as readonly unknown[])[0] === 'object' &&
        (matrices[0] as readonly unknown[])[0] !== null &&
        'toArray' in ((matrices[0] as readonly unknown[])[0] as object)))
  ) {
    // Distinguish single 3D array [A0, A1, ...] from a single 2D matrix A0.
    const first = (matrices[0] as readonly unknown[])[0];
    const isListOfMatrices =
      (Array.isArray(first) && (first.length === 0 || Array.isArray(first[0]))) ||
      (typeof first === 'object' && first !== null && 'toArray' in first);
    rawList = isListOfMatrices
      ? (matrices[0] as readonly NativeMatrixInput<readonly number[][]>[])
      : (matrices as readonly NativeMatrixInput<readonly number[][]>[]);
  } else {
    rawList = matrices as readonly NativeMatrixInput<readonly number[][]>[];
  }

  if (rawList.length < 2) {
    throw new RangeError('polyeig: at least 2 square matrices (degree >= 1) are required');
  }

  const mats: number[][][] = rawList.map((m, idx) => {
    const rows = nativeMatrixRows(m);
    const n = rows.length;
    const copy: number[][] = new Array(n);
    for (let i = 0; i < n; i++) {
      if (rows[i].length !== n) {
        throw notSquareError(`polyeig: matrix ${idx} must be square`);
      }
      assertAllFinite('polyeig', rows[i]);
      copy[i] = rows[i].slice();
    }
    return copy;
  });

  const n = mats[0].length;
  for (let k = 1; k < mats.length; k++) {
    if (mats[k].length !== n) {
      throw new RangeError(
        `polyeig: all matrices must have the same dimension (matrix 0 is ${n}x${n}, matrix ${k} is ${mats[k].length}x${mats[k].length})`
      );
    }
  }
  if (n === 0) {
    return { values: [], vectors: [], conditionNumbers: [] };
  }

  const p = mats.length - 1;
  const dim = p * n;
  assertAllocSize('polyeig', [dim, dim]);

  let rawValues: ComplexPair[];
  let rawVectors: ComplexPair[][];

  if (isNonsingularMatrix(mats[p])) {
    const solved = solveRegularCompanion(mats);
    rawValues = solved.values;
    rawVectors = solved.vectors;
  } else if (isNonsingularMatrix(mats[0])) {
    // Reciprocal reversal: Q(μ) = A_p + μ A_{p-1} + ... + μ^p A_0, λ = 1 / μ.
    const reversed = mats.slice().reverse();
    const solved = solveRegularCompanion(reversed);
    const maxMu = solved.values.reduce((acc, v) => Math.max(acc, Math.hypot(v.re, v.im)), 1);
    const zeroTol = 1e-12 * maxMu;
    rawValues = solved.values.map((mu) => {
      if (Math.hypot(mu.re, mu.im) <= zeroTol) {
        return { re: Infinity, im: 0 };
      }
      const inv = complexDiv(1, 0, mu.re, mu.im);
      return { re: cleanZero(inv.re), im: cleanZero(inv.im) };
    });
    rawVectors = solved.vectors;
  } else {
    // Both A_0 and A_p are singular: choose a shift s where P(s) is nonsingular and
    // substitute λ = s + 1/μ so B_p = P(s) is nonsingular.
    const candidateShifts = [1, -1, 2, -2, 0.5, -0.5, 3, -3, 0.25, -0.25, 5, -7, 11.3, -13.7];
    let shift: number | null = null;
    for (const s of candidateShifts) {
      const Ps = Array.from({ length: n }, () => new Array<number>(n).fill(0));
      let sp = 1;
      for (let k = 0; k <= p; k++) {
        for (let i = 0; i < n; i++) {
          for (let j = 0; j < n; j++) {
            Ps[i][j] += sp * mats[k][i][j];
          }
        }
        sp *= s;
      }
      if (isNonsingularMatrix(Ps)) {
        shift = s;
        break;
      }
    }
    if (shift === null) {
      throw new RangeError(
        'polyeig: singular matrix polynomial (det(P(lambda)) === 0 identically)'
      );
    }
    // B_j = sum_{k = p - j}^p C(k, p - j) * shift^(k - (p - j)) * A_k
    const B: number[][][] = Array.from({ length: p + 1 }, (_, j) => {
      const Bj = Array.from({ length: n }, () => new Array<number>(n).fill(0));
      const m = p - j;
      for (let k = m; k <= p; k++) {
        const coeff = binom(k, m) * Math.pow(shift, k - m);
        for (let i = 0; i < n; i++) {
          for (let col = 0; col < n; col++) {
            Bj[i][col] += coeff * mats[k][i][col];
          }
        }
      }
      return Bj;
    });
    const solved = solveRegularCompanion(B);
    const maxMu = solved.values.reduce((acc, v) => Math.max(acc, Math.hypot(v.re, v.im)), 1);
    const zeroTol = 1e-12 * maxMu;
    rawValues = solved.values.map((mu) => {
      if (Math.hypot(mu.re, mu.im) <= zeroTol) {
        return { re: Infinity, im: 0 };
      }
      const inv = complexDiv(1, 0, mu.re, mu.im);
      return { re: cleanZero(shift + inv.re), im: cleanZero(inv.im) };
    });
    rawVectors = solved.vectors;
  }

  // Compute Tisseur eigenvalue condition numbers:
  // kappa(λ) = (sum_{k=0}^p |λ|^k ||A_k||_2) / |y^H P'(λ) x|
  const norms = mats.map((A) => matrix2Norm(A));
  const conditionNumbers = new Array<number>(dim);
  for (let j = 0; j < dim; j++) {
    const lam = rawValues[j];
    const x = rawVectors[j];
    if (!Number.isFinite(lam.re) || !Number.isFinite(lam.im)) {
      conditionNumbers[j] = Infinity;
      continue;
    }
    const { pRe, pIm, dpRe, dpIm } = evalMatrixPoly(mats, lam.re, lam.im);
    const y = leftNullVector(pRe, pIm);
    // Compute z = P'(λ) x
    let dotRe = 0;
    let dotIm = 0;
    for (let i = 0; i < n; i++) {
      let zr = 0;
      let zi = 0;
      for (let col = 0; col < n; col++) {
        zr += dpRe[i][col] * x[col].re - dpIm[i][col] * x[col].im;
        zi += dpRe[i][col] * x[col].im + dpIm[i][col] * x[col].re;
      }
      // y^H z = (y_r - i y_i)(z_r + i z_i)
      dotRe += y[i].re * zr + y[i].im * zi;
      dotIm += y[i].re * zi - y[i].im * zr;
    }
    const denom = Math.hypot(dotRe, dotIm);
    const lamAbs = Math.hypot(lam.re, lam.im);
    let numer = 0;
    let powAbs = 1;
    for (let k = 0; k <= p; k++) {
      numer += powAbs * norms[k];
      powAbs *= lamAbs;
    }
    conditionNumbers[j] = denom > 0 ? numer / denom : Infinity;
  }

  return {
    values: rawValues.map((v) => makeComplex(v.re, v.im)),
    vectors: rawVectors.map((vec) => vec.map((c) => makeComplex(c.re, c.im))),
    conditionNumbers,
  };
}
