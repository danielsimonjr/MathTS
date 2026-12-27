/**
 * Matrices of exact expressions: reading, writing and the operations that the symbolic
 * factorizations share. Symbols stand for real numbers.
 *
 * @packageDocumentation
 */

import { isFraction } from '@danielsimonjr/mathts-core';
import { isSymMatrixValue, isSymValue } from '../../../../functions/src/shared/sym-brand.js';
import {
  type Sx,
  SX_I,
  SX_ONE,
  SX_ZERO,
  sxAdd,
  sxCall,
  sxDiv,
  sxFreeSymbols,
  sxHas,
  sxInteger,
  sxIsZeroNum,
  sxMul,
  sxNeg,
  sxNum,
  sxPow,
  sxSplitCoefficient,
  sxSub,
} from '../exact-expression/sx.js';
import { splitParts } from '../exact-expression/sx-polar.js';
import { sxSimplify } from '../exact-expression/sx-rational.js';
import { evaluateSx, printSx, sxIsZero, toSx } from '../exact-expression/sx-text.js';
import type { SymEntryInput, SymMatrixInput } from './symbolic-matrix.js';

/** A symbolic matrix, or a vector of entries. */
export type SymArrayInput = SymMatrixInput | readonly SymEntryInput[];

/** Whether the input is one list of entries. */
export function isEntryList(A: SymArrayInput): A is readonly SymEntryInput[] {
  return !isSymMatrixValue(A) && Array.isArray(A) && !A.some(Array.isArray);
}

/** Read an entry: a number, text, a fraction or a `SymExpr`. */
export function readEntry(value: unknown, caller: string, name = 'an entry'): Sx {
  if (isSymValue(value)) return toSx(value.expr, caller, name);
  if (isFraction(value)) return sxNum(value.numerator, value.denominator);
  return toSx(value, caller, name);
}

/** Read a matrix, or a list of entries as one row. */
export function readExactRows(A: SymArrayInput, caller: string): Sx[][] {
  const rows: unknown = isSymMatrixValue(A) ? A.entries : isEntryList(A) && A.length > 0 ? [A] : A;
  if (!Array.isArray(rows)) throw new TypeError(`${caller}: expected a matrix of expressions`);
  return rows.map((row: unknown, i) => {
    if (!Array.isArray(row)) throw new TypeError(`${caller}: row ${i} is not a list`);
    if (row.length !== (rows[0] as unknown[]).length) {
      throw new RangeError(`${caller}: the rows do not have the same length`);
    }
    return row.map((v: unknown) => readEntry(v, caller));
  });
}

/** Write a matrix as text. */
export const writeRows = (A: readonly (readonly Sx[])[]): string[][] =>
  A.map((row) => row.map(printSx));

/** The complex conjugate, for real symbols. */
export function conjugateSx(e: Sx): Sx {
  if (!sxHas(e, 'i')) return e;
  const [re, im] = splitParts(e);
  return sxSub(re, sxMul(SX_I, im));
}

/** The conjugate transpose. */
export const exactAdjoint = (A: readonly (readonly Sx[])[]): Sx[][] =>
  (A[0] ?? []).map((_, j) => A.map((row) => conjugateSx(row[j])));

/** The product of two matrices, simplified. */
export function exactProduct(A: readonly (readonly Sx[])[], B: readonly (readonly Sx[])[]): Sx[][] {
  return A.map((row) =>
    (B[0] ?? []).map((_, j) => sxSimplify(sxAdd(...row.map((v, k) => sxMul(v, B[k][j])))))
  );
}

/** The inner product `u* v` of two columns. */
export const exactInnerProduct = (u: readonly Sx[], v: readonly Sx[]): Sx =>
  sxSimplify(sxAdd(...u.map((a, i) => sxMul(conjugateSx(a), v[i]))));

/** The identity matrix. */
export const exactIdentity = (n: number): Sx[][] =>
  Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (__, j) => (i === j ? SX_ONE : SX_ZERO))
  );

/** Reduced row echelon form, and the columns of the pivots. */
export function reduceRows(A: readonly (readonly Sx[])[]): { rows: Sx[][]; pivots: number[] } {
  const m = A.map((row) => row.map(sxSimplify));
  const pivots: number[] = [];
  const cols = m[0]?.length ?? 0;
  for (let c = 0; c < cols && pivots.length < m.length; c++) {
    const top = pivots.length;
    let at = -1;
    for (let i = top; i < m.length; i++) {
      if (sxIsZero(m[i][c])) m[i][c] = SX_ZERO;
      // A pivot without symbols is not zero for any value of the symbols.
      else if (at < 0 || (m[i][c].kind === 'num' && m[at][c].kind !== 'num')) at = i;
    }
    if (at < 0) continue;
    [m[top], m[at]] = [m[at], m[top]];
    const p = m[top][c];
    m[top] = m[top].map((v, k) => (k === c ? SX_ONE : k < c ? v : sxSimplify(sxDiv(v, p))));
    for (let i = 0; i < m.length; i++) {
      const f = m[i][c];
      if (i === top || sxIsZeroNum(f)) continue;
      m[i] = m[i].map((v, k) =>
        k === c ? SX_ZERO : k < c ? v : sxSimplify(sxSub(v, sxMul(f, m[top][k])))
      );
    }
    pivots.push(c);
  }
  return { rows: m, pivots };
}

/** A basis of the solutions of `A x = 0`, as columns in lists. */
export function exactKernel(A: readonly (readonly Sx[])[]): Sx[][] {
  const { rows, pivots } = reduceRows(A);
  const n = A[0]?.length ?? 0;
  const out: Sx[][] = [];
  for (let c = 0; c < n; c++) {
    if (pivots.includes(c)) continue;
    const v: Sx[] = Array.from({ length: n }, () => SX_ZERO);
    v[c] = SX_ONE;
    pivots.forEach((p, i) => (v[p] = sxNeg(rows[i][c])));
    out.push(v);
  }
  return out;
}

/** The real root of order `n >= 1` of a real expression. */
export function realRootSx(value: Sx, n: number): Sx {
  const x = sxSimplify(value);
  const even = n % 2 === 0;
  const e = sxNum(1, n);
  const free = sxFreeSymbols(x).size > 0;
  if (!free) {
    const v = evaluateSx(x);
    if (v.im !== 0) throw new RangeError('the value is not real');
    if (v.re >= 0) return sxPow(x, e);
    if (even) throw new RangeError(`${printSx(x)} has no real root of order ${n}`);
    return sxNeg(sxPow(sxNeg(x), e));
  }
  // The root of c*p^(k n)*r is root(c)*p^k*root(r), with abs(p^k) for an even n.
  const { c, rest } = sxSplitCoefficient(x);
  const [roots, left]: [Sx[], Sx[]] = [[], []];
  const parts = rest === null ? [] : rest.kind === 'mul' ? rest.factors : [rest];
  for (const f of parts) {
    const k = f.kind === 'pow' ? sxInteger(f.exp) : null;
    if (f.kind === 'pow' && k !== null && k % n === 0) {
      const p = sxPow(f.base, sxNum(k / n));
      roots.push(even && (k / n) % 2 !== 0 ? sxCall('abs', p) : p);
    } else left.push(f);
  }
  const negative = c.num < 0n;
  const size = sxNum(negative ? -c.num : c.num, c.den);
  if (even) {
    const inner = negative ? sxNeg(sxMul(...left)) : sxMul(...left);
    return sxMul(
      ...roots,
      sxPow(size, e),
      left.length === 0 && !negative ? sxNum(1) : sxPow(inner, e)
    );
  }
  // nthroot(y, n) for an odd n is sign(y)*abs(y)^(1/n) for a real y.
  const inner = sxMul(...left);
  const odd =
    left.length === 0 ? sxNum(1) : sxMul(sxCall('sign', inner), sxPow(sxCall('abs', inner), e));
  return sxMul(sxNum(negative ? -1 : 1), ...roots, sxPow(size, e), odd);
}
