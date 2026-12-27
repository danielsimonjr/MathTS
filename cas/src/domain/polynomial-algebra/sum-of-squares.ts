/**
 * Polynomials as sums of squares: `PolynomialSumOfSquaresList`.
 *
 * A polynomial is a sum of squares exactly when it is `z' G z` with a positive semidefinite matrix `G`
 * over a vector `z` of monomials. A semidefinite program finds a matrix far from the boundary, which
 * is rounded to rational numbers inside the space of all such matrices, and an exact `L D L'`
 * factorization gives the squares. When every such matrix is singular, its kernel is removed first.
 *
 * @packageDocumentation
 */

import { Fraction, FRACTION_ONE, FRACTION_ZERO } from '@danielsimonjr/mathts-core';
import { semidefiniteOptimization } from '../../../../functions/src/numeric/mathprog/cone-programming.js';
import {
  type Sx,
  sxAdd,
  sxExpand,
  sxMul,
  sxNum,
  sxRational,
  sxSqrt,
} from '../exact-expression/sx.js';
import { printSx } from '../exact-expression/sx-text.js';
import { monomialSx, polynomialInput, sparseTerms, variableList } from './coefficient-field.js';

type Matrix = Fraction[][];

/** Solve `A t = b` exactly: a solution and a basis of the kernel, or null. */
function solveExact(A: Matrix, b: readonly Fraction[]): { x: Fraction[]; kernel: Matrix } | null {
  const n = A[0]?.length ?? 0;
  const m = A.map((row, i) => [...row, b[i]]);
  const pivots: number[] = [];
  for (let c = 0; c <= n; c++) {
    const top = pivots.length;
    const at = m.findIndex((row, i) => i >= top && !row[c].isZero());
    if (at < 0) continue;
    if (c === n) return null;
    [m[top], m[at]] = [m[at], m[top]];
    const inv = m[top][c].inverse();
    m[top] = m[top].map((v) => (v.isZero() ? v : v.mul(inv)));
    m.forEach((row, i) => {
      if (i === top || row[c].isZero()) return;
      const f = row[c];
      m[i] = row.map((v, k) => (m[top][k].isZero() ? v : v.sub(f.mul(m[top][k]))));
    });
    pivots.push(c);
  }
  const x = Array.from({ length: n }, () => FRACTION_ZERO);
  pivots.forEach((c, i) => (x[c] = m[i][n]));
  const kernel: Matrix = [];
  for (let c = 0; c < n; c++) {
    if (pivots.includes(c)) continue;
    const v = Array.from({ length: n }, () => FRACTION_ZERO);
    v[c] = FRACTION_ONE;
    pivots.forEach((p, i) => (v[p] = m[i][c].neg()));
    kernel.push(v);
  }
  return { x, kernel };
}

/** `G = L D L'` with a unit lower triangular `L`, or null when `G` has a negative eigenvalue. */
function factorLdl(G: Matrix): { L: Matrix; D: Fraction[] } | null {
  const n = G.length;
  const a = G.map((row) => [...row]);
  const L: Matrix = a.map((_, i) => a.map((__, j) => (i === j ? FRACTION_ONE : FRACTION_ZERO)));
  const D: Fraction[] = [];
  for (let k = 0; k < n; k++) {
    const d = a[k][k];
    D.push(d);
    if (d.numerator < 0n) return null;
    if (d.isZero()) {
      if (a.some((row, i) => i > k && !row[k].isZero())) return null;
      continue;
    }
    for (let i = k + 1; i < n; i++) L[i][k] = a[i][k].div(d);
    for (let i = k + 1; i < n; i++) {
      if (L[i][k].isZero()) continue;
      for (let j = k + 1; j < n; j++) a[i][j] = a[i][j].sub(L[i][k].mul(a[k][j]));
    }
    for (let i = k + 1; i < n; i++) a[k][i] = FRACTION_ZERO;
  }
  return { L, D };
}

/** The denominators that a matrix is rounded to: small ones first, for short results. */
const denominators = [1, 2, 3, 4, 5, 6, 12, 60, 256, 2 ** 12, 2 ** 20, 2 ** 32, 2 ** 44];

/** The nearest fraction with a denominator `d`. */
function roundTo(x: number, d: number): Fraction {
  return new Fraction(BigInt(Math.round(x * d)), BigInt(d));
}

/** The eigenvectors of a symmetric matrix with small eigenvalues, as rational row echelon form. */
function nearKernel(G: number[][], tol: number): Fraction[][] | null {
  // Gaussian elimination with complete pivoting; rows below `tol` belong to the kernel.
  const n = G.length;
  const m = G.map((row) => [...row]);
  const pivots: number[] = [];
  for (let r = 0; r < n; r++) {
    let best = { v: tol, i: -1, j: -1 };
    for (let i = r; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (!pivots.includes(j) && Math.abs(m[i][j]) > best.v)
          best = { v: Math.abs(m[i][j]), i, j };
      }
    }
    if (best.i < 0) break;
    [m[r], m[best.i]] = [m[best.i], m[r]];
    const p = m[r][best.j];
    m[r] = m[r].map((v) => v / p);
    for (let i = 0; i < n; i++) {
      if (i === r) continue;
      const f = m[i][best.j];
      m[i] = m[i].map((v, k) => v - f * m[r][k]);
    }
    pivots.push(best.j);
  }
  if (pivots.length === n || pivots.length === 0) return null;
  const kernel: Fraction[][] = [];
  for (let c = 0; c < n; c++) {
    if (pivots.includes(c)) continue;
    const v = Array.from({ length: n }, () => FRACTION_ZERO);
    v[c] = FRACTION_ONE;
    for (const [i, p] of pivots.entries()) {
      const r = simpleFraction(-m[i][c]);
      if (r === null) return null;
      v[p] = r;
    }
    kernel.push(v);
  }
  return kernel;
}

/** The fraction with the smallest denominator that is within `1e-4` of a number, below 1000. */
function simpleFraction(x: number): Fraction | null {
  for (let d = 1; d <= 1000; d++) {
    const n = Math.round(x * d);
    if (Math.abs(x - n / d) < 1e-4 / Math.max(1, Math.sqrt(d)))
      return new Fraction(BigInt(n), BigInt(d));
  }
  return null;
}

/** The monomials that can occur in the squares: half of the Newton polytope, made smaller. */
function squareMonomials(support: ReadonlyMap<string, Fraction>, n: number): number[][] {
  const all = [...support.keys()].map((k) => k.split(',').map(Number));
  const degrees = all.map((p) => p.reduce((a, b) => a + b, 0));
  const [low, high] = [Math.min(...degrees) / 2, Math.max(...degrees) / 2];
  const box = Array.from({ length: n }, (_, i) => Math.max(...all.map((p) => p[i])) / 2);
  let out: number[][] = [[]];
  for (let i = 0; i < n; i++) {
    out = out.flatMap((p) => Array.from({ length: Math.floor(box[i]) + 1 }, (_, k) => [...p, k]));
    if (out.length > 5000) return out;
  }
  out = out.filter((p) => {
    const d = p.reduce((a, b) => a + b, 0);
    return d >= low && d <= high;
  });
  // The square of a monomial must occur in the polynomial or cancel with a mixed product.
  for (let before = -1; before !== out.length;) {
    before = out.length;
    const products = new Set<string>();
    out.forEach((p, i) =>
      out.forEach((q, j) => {
        if (i !== j) products.add(p.map((v, k) => v + q[k]).join());
      })
    );
    out = out.filter((p) => {
      const square = p.map((v) => 2 * v).join();
      return support.has(square) || products.has(square);
    });
  }
  return out;
}

/**
 * Write a polynomial with rational coefficients as a sum of squares of polynomials (Wolfram
 * `PolynomialSumOfSquaresList`).
 *
 * @param poly - The polynomial
 * @param vars - Its variables, optional; there must be no other symbol
 * @returns Polynomials whose squares add up to `poly` exactly, `[]` for the zero polynomial, or null
 *   when the polynomial is not a sum of squares (it can still have no negative value, as the
 *   polynomial of Motzkin shows)
 * @throws RangeError when the problem is too large, or too close to the boundary to be decided
 *
 * @example
 * PolynomialSumOfSquaresList('x^2 + 2*x*y + 3*y^2') // => ['x + y', 'sqrt(2)*y']
 * PolynomialSumOfSquaresList('x^2 - 1')             // => null
 */
export function PolynomialSumOfSquaresList(
  poly: string | number,
  vars?: string | readonly string[]
): string[] | null {
  return decompose(poly, vars, (d, sum) => {
    const root = sxSqrt(sxNum(d.numerator, d.denominator));
    return printSx(sxExpand(sxMul(root, sum)));
  });
}

/** Exact LDL factors before the public formatter absorbs the weights into square roots. */
export function rationalSquares(poly: string | number, vars?: string | readonly string[]) {
  return decompose(poly, vars, (d, sum) => ({
    numerator: d.numerator,
    denominator: d.denominator,
    polynomial: printSx(sum),
  }));
}

function decompose<T>(
  poly: string | number,
  vars: string | readonly string[] | undefined,
  format: (weight: Fraction, sum: Sx) => T
): T[] | null {
  const caller = 'PolynomialSumOfSquaresList';
  const e = polynomialInput(poly, caller);
  const names = variableList(vars, [e], caller);
  const support = new Map<string, Fraction>();
  for (const t of sparseTerms(sxExpand(e), names, caller)) {
    const c = sxRational(t.c);
    if (c === null) {
      throw new RangeError(`${caller}: the coefficient ${printSx(t.c)} is not a rational number`);
    }
    support.set(t.powers.join(), new Fraction(c.num, c.den));
  }
  if (support.size === 0) return [];
  const z = squareMonomials(support, names.length).reverse();
  if (z.length === 0) return null;
  if (z.length > 24)
    throw new RangeError(`${caller}: the squares would have ${z.length} monomials`);
  // Rows of B: the basis in use, as combinations of the monomials.
  let B: Matrix = z.map((_, i) => z.map((__, j) => (i === j ? FRACTION_ONE : FRACTION_ZERO)));
  for (;;) {
    const n = B.length;
    const pairs: Array<[number, number]> = [];
    for (let i = 0; i < n; i++) for (let j = i; j < n; j++) pairs.push([i, j]);
    // One equation for each monomial of the products.
    const rows = new Map<string, Fraction[]>();
    for (const key of support.keys())
      rows.set(
        key,
        pairs.map(() => FRACTION_ZERO)
      );
    pairs.forEach(([i, j], at) => {
      B[i].forEach((u, a) => {
        if (u.isZero()) return;
        B[j].forEach((v, b) => {
          if (v.isZero()) return;
          const key = z[a].map((p, k) => p + z[b][k]).join();
          let row = rows.get(key);
          if (row === undefined) rows.set(key, (row = pairs.map(() => FRACTION_ZERO)));
          const c = u.mul(v);
          row[at] = row[at].add(i === j ? c : c.add(c));
        });
      });
    });
    const keys = [...rows.keys()];
    const solved = solveExact(
      keys.map((k) => rows.get(k) ?? []),
      keys.map((k) => support.get(k) ?? FRACTION_ZERO)
    );
    if (solved === null) return null;
    const matrix = (v: readonly Fraction[]): Matrix => {
      const G: Matrix = B.map(() => B.map(() => FRACTION_ZERO));
      pairs.forEach(([i, j], at) => {
        G[i][j] = v[at];
        G[j][i] = v[at];
      });
      return G;
    };
    const finish = (G: Matrix): T[] | null => {
      const ldl = factorLdl(G);
      if (ldl === null) return null;
      const basis = B.map((row): Sx =>
        sxAdd(
          ...row.map((c, a) => sxMul(sxNum(c.numerator, c.denominator), monomialSx(z[a], names)))
        )
      );
      return ldl.D.flatMap((d, k) => {
        if (d.isZero()) return [];
        const sum = sxAdd(
          ...basis.map((b, i) => {
            const c = ldl.L[i][k];
            return sxMul(sxNum(c.numerator, c.denominator), b);
          })
        );
        return [format(d, sxExpand(sum))];
      });
    };
    const base = matrix(solved.x);
    if (solved.kernel.length === 0) return finish(base);
    const moves = solved.kernel.map(matrix);
    const scale = Math.max(1, ...base.flat().map((v) => Math.abs(v.toNumber())));
    // Maximize the smallest eigenvalue s of base + sum(t_k*moves_k), with s <= scale.
    const block = (G: Matrix, corner: number): number[][] => [
      ...G.map((row) => [...row.map((v) => v.toNumber()), 0]),
      [...G.map(() => 0), corner],
    ];
    const shift = block(matrix(solved.x.map(() => FRACTION_ZERO)), -1);
    B.forEach((_, i) => (shift[i][i] = -1));
    const answer = semidefiniteOptimization(
      [...moves.map(() => 0), -1],
      [block(base, scale), ...moves.map((G) => block(G, 0)), shift]
    );
    if (!answer.x.every(Number.isFinite)) {
      throw new RangeError(`${caller}: the semidefinite program was not solved`);
    }
    const t = answer.x.slice(0, moves.length);
    const smallest = answer.x[moves.length];
    if (smallest < -1e-6 * scale) return null;
    for (const d of denominators) {
      const at = solved.x.map((v, i) =>
        t.reduce((s, c, k) => s.add(roundTo(c, d).mul(solved.kernel[k][i])), v)
      );
      const out = finish(matrix(at));
      if (out !== null) return out;
    }
    // Every matrix is singular: restrict the squares to the complement of the common kernel.
    const numeric = base.map((row, i) =>
      row.map((v, j) => v.toNumber() + t.reduce((s, c, k) => s + c * moves[k][i][j].toNumber(), 0))
    );
    const kernel = nearKernel(numeric, 1e-3 * scale);
    if (kernel === null) {
      throw new RangeError(`${caller}: the polynomial is too close to the boundary to be decided`);
    }
    // v in the kernel means that no square holds B'v: keep the rows w with w.v = 0.
    const kept = solveExact(
      kernel,
      kernel.map(() => FRACTION_ZERO)
    );
    if (kept === null || kept.kernel.length === 0 || kept.kernel.length >= n) return null;
    B = kept.kernel.map((w) =>
      z.map((_, a) => w.reduce((s, c, i) => s.add(c.mul(B[i][a])), FRACTION_ZERO))
    );
  }
}
