/**
 * Exact forms of the MATLAB matrix functions `rref`, `qr`, `orth`, `pinv`, `svd`, `sqrtm` and `norm`
 * for matrices of expressions. The numeric functions keep their names. Symbols stand for real
 * numbers, and a condition on them, such as a pivot that is not zero, holds for general values.
 *
 * @packageDocumentation
 */

import { notSquareError } from '@danielsimonjr/mathts-core/internal';
import { Root } from '../../../../functions/src/special/wave-and-other/holonomic-roots.js';
import { polynomialRadicals } from '../equation-solving/polynomial-radicals.js';
import {
  type Sx,
  SX_HALF,
  SX_ONE,
  SX_ZERO,
  sxAdd,
  sxCall,
  sxDiv,
  sxExpand,
  sxFreeSymbols,
  sxHas,
  sxInteger,
  sxIsZeroNum,
  sxMul,
  sxNeg,
  sxNum,
  sxPow,
  sxRational,
  sxReplaceSymbol,
  sxSqrt,
  sxSub,
  sxSym,
} from '../exact-expression/sx.js';
import {
  factorIntegers,
  sxCoefficients,
  sxPolynomial,
  sxRationalCoefficients,
  sxSimplify,
  toPrimitiveIntegers,
} from '../exact-expression/sx-rational.js';
import {
  evaluateSx,
  parseSx,
  printSx,
  sxConstantSign,
  sxIsZero,
} from '../exact-expression/sx-text.js';
import { sparseTerms } from '../polynomial-algebra/coefficient-field.js';
import { FactorList } from '../symbolic-polynomial/poly-factor-ext.js';
import type { SymInput } from '../symbolic-toolbox/sym-core.js';
import {
  conjugateSx,
  exactAdjoint,
  exactIdentity,
  exactKernel,
  exactProduct,
  exactInnerProduct,
  readEntry,
  realRootSx,
  readExactRows,
  reduceRows,
  type SymArrayInput,
  writeRows,
} from './exact-rows.js';
import type { SymMatrixInput } from './symbolic-matrix.js';

const columnsOf = (A: readonly (readonly Sx[])[]): Sx[][] =>
  (A[0] ?? []).map((_, j) => A.map((row) => row[j]));

/** The absolute value of a real or complex number, or of a real expression. */
function absoluteValue(e: Sx): Sx {
  const s = sxSimplify(e);
  if (sxHas(s, 'i')) return sxSqrt(sxSimplify(sxMul(s, conjugateSx(s))));
  const sign = sxFreeSymbols(s).size === 0 ? sxConstantSign(s) : null;
  return sign === null ? sxCall('abs', s) : sign < 0 ? sxNeg(s) : s;
}

/** A column divided by its length. */
function normalized(v: readonly Sx[], squared: Sx): Sx[] {
  const length = sxSimplify(sxSqrt(squared));
  return v.map((a) => sxSimplify(sxDiv(a, length)));
}

/** Gram-Schmidt: an orthogonal basis of the columns, with the coefficients of each column. */
function orthogonalize(columns: readonly Sx[][]): Array<{ v: Sx[]; squared: Sx }> {
  const basis: Array<{ v: Sx[]; squared: Sx }> = [];
  for (const column of columns) {
    let v = [...column];
    for (const b of basis) {
      const f = sxDiv(exactInnerProduct(b.v, column), b.squared);
      if (!sxIsZeroNum(f)) v = v.map((a, i) => sxSimplify(sxSub(a, sxMul(f, b.v[i]))));
    }
    if (v.every(sxIsZero)) continue;
    basis.push({ v, squared: exactInnerProduct(v, v) });
  }
  return basis;
}

/**
 * The reduced row echelon form of a symbolic matrix (MATLAB `rref(sym)`), with exact arithmetic.
 *
 * @example
 * symRref([[3, 1, 1], [1, 3, 2]])     // => [['1', '0', '1/8'], ['0', '1', '5/8']]
 * symRref([['a', 'b'], ['c', 'd']])   // => [['1', '0'], ['0', '1']], for a*d != b*c
 */
export function symRref(A: SymMatrixInput): string[][] {
  return writeRows(reduceRows(readExactRows(A, 'symRref')).rows);
}

/** The name of the variable of a characteristic polynomial. */
const SPECTRAL = 'lambda_';

/** Result of {@link symQr}. */
export interface SymbolicQrResult {
  /** Matrix with orthonormal columns. */
  Q: string[][];
  /** Upper triangular matrix with `A = Q*R`. */
  R: string[][];
}

/**
 * The QR factorization of a symbolic matrix (MATLAB `qr(sym)`), by the Gram-Schmidt method. The
 * diagonal of `R` is not negative.
 *
 * @param A - Matrix with `m` rows and `n` columns
 * @param size - `'full'` (default) gives a square `Q`; `'econ'` gives `min(m, n)` columns
 *
 * @example
 * symQr([[3, 1], [4, 2]])
 * // => { Q: [['3/5', '-4/5'], ['4/5', '3/5']], R: [['5', '11/5'], ['0', '2/5']] }
 */
export function symQr(A: SymMatrixInput, size: 'full' | 'econ' = 'full'): SymbolicQrResult {
  if (size !== 'full' && size !== 'econ') {
    throw new RangeError("symQr: size must be 'full' or 'econ'");
  }
  const rows = readExactRows(A, 'symQr').map((row) => row.map(sxSimplify));
  const m = rows.length;
  const n = rows[0]?.length ?? 0;
  if (m === 0 || n === 0) return { Q: writeRows(exactIdentity(m)), R: rows.map(() => []) };
  const basis = orthogonalize(columnsOf(rows));
  const q = basis.map((b) => normalized(b.v, b.squared));
  const want = size === 'full' ? m : Math.min(m, n);
  if (q.length < want) {
    // Complete the basis with the unit vectors.
    const more = orthogonalize([...basis.map((b) => b.v), ...exactIdentity(m)]);
    q.push(...more.slice(q.length, want).map((b) => normalized(b.v, b.squared)));
  }
  const Q = columnsOf(q);
  let R = exactProduct(exactAdjoint(Q), rows);
  // Entries below the diagonal are zero by construction when the matrix has full column rank.
  R = R.map((row, i) => row.map((v, j) => (i > j && sxIsZero(v) ? SX_ZERO : v)));
  return { Q: writeRows(Q), R: writeRows(R) };
}

/** Options of {@link symOrth}. */
export interface SymOrthOptions {
  /** False gives orthogonal columns without a division by their lengths. */
  normalize?: boolean;
}

/**
 * An orthonormal basis of the column space of a symbolic matrix, as columns (MATLAB `orth(sym)`).
 *
 * @param A - The matrix
 * @param options - `normalize`: false gives orthogonal columns (`'skipnormalization'`)
 * @returns A matrix with one column for each dimension of the space
 *
 * @example
 * symOrth([[2, -3, -1], [1, 1, -1], [0, 1, -1]], { normalize: false })
 */
export function symOrth(A: SymMatrixInput, options: SymOrthOptions = {}): string[][] {
  const { normalize = true } = options;
  if (typeof normalize !== 'boolean') throw new TypeError('symOrth: normalize must be a boolean');
  const rows = readExactRows(A, 'symOrth');
  const basis = orthogonalize(columnsOf(rows));
  if (basis.length === 0) return rows.map(() => []);
  return writeRows(columnsOf(basis.map((b) => (normalize ? normalized(b.v, b.squared) : b.v))));
}

/** The inverse of a square matrix that has one. */
function exactInverse(A: readonly (readonly Sx[])[]): Sx[][] {
  const n = A.length;
  const eye = exactIdentity(n);
  return reduceRows(A.map((row, i) => [...row, ...eye[i]])).rows.map((row) => row.slice(n));
}

/**
 * The Moore-Penrose inverse of a symbolic matrix (MATLAB `pinv(sym)`), from a rank factorization.
 *
 * @example
 * symPinv([['a'], ['b']]) // => [['a/(a^2 + b^2)', 'b/(a^2 + b^2)']]
 */
export function symPinv(A: SymMatrixInput): string[][] {
  const rows = readExactRows(A, 'symPinv');
  const n = rows[0]?.length ?? 0;
  const { rows: R, pivots } = reduceRows(rows);
  if (pivots.length === 0) return Array.from({ length: n }, () => rows.map(() => '0'));
  // A = C*F with the pivot columns C and the nonzero rows F.
  const C = rows.map((row) => pivots.map((j) => row[j]));
  const F = R.slice(0, pivots.length);
  const [Ch, Fh] = [exactAdjoint(C), exactAdjoint(F)];
  const right = exactProduct(exactInverse(exactProduct(Ch, C)), Ch);
  return writeRows(exactProduct(exactProduct(Fh, exactInverse(exactProduct(F, Fh))), right));
}

/** The characteristic polynomial, lowest degree first (Faddeev-LeVerrier). */
function characteristic(A: readonly (readonly Sx[])[]): Sx[] {
  const n = A.length;
  const c: Sx[] = Array.from({ length: n + 1 }, () => SX_ZERO);
  c[n] = SX_ONE;
  let M = exactIdentity(n);
  for (let k = 1; k <= n; k++) {
    const AM = exactProduct(A, M);
    c[n - k] = sxSimplify(sxMul(sxNum(-1, k), sxAdd(...AM.map((row, i) => row[i]))));
    M = AM.map((row, i) => row.map((v, j) => (i === j ? sxSimplify(sxAdd(v, c[n - k])) : v)));
  }
  return c;
}

interface Eigenvalue {
  readonly value: Sx;
  readonly mult: number;
  /** Degree of the irreducible polynomial of the value. */
  readonly degree: number;
  /** The value as a number, or null when it holds symbols. */
  readonly approx: number | null;
}

/** The irreducible factors of a polynomial, or the polynomial when its coefficients are not rational. */
function splitPolynomial(c: readonly Sx[]): Array<{ c: Sx[]; mult: number }> {
  const e = sxPolynomial(c, sxSym(SPECTRAL));
  const names = [...sxFreeSymbols(e)];
  const whole = [{ c: [...c], mult: 1 }];
  if (!hasRationalTerms(e, names)) return whole;
  // The polynomial is monic, so it is irreducible when one choice of numbers for the symbols gives an
  // irreducible polynomial. This saves a factorization in several variables.
  for (const start of names.length > 1 ? [2n, 5n, 11n] : []) {
    let at = e;
    const rest = names.filter((v) => v !== SPECTRAL);
    rest.forEach((v, i) => (at = sxReplaceSymbol(at, v, sxNum(start + 3n * BigInt(i * i + i)))));
    const values = sxRationalCoefficients(sxExpand(at), SPECTRAL);
    if (values === null) continue;
    const parts = factorIntegers(toPrimitiveIntegers(values).ints);
    if (parts.length === 1 && parts[0].mult === 1) return whole;
  }
  return FactorList(printSx(e)).flatMap(([factor, mult]) => {
    const list = sxCoefficients(parseSx(factor), SPECTRAL) ?? [];
    return list.length > 1 ? [{ c: list, mult }] : [];
  });
}

/** Whether an expression is a polynomial with rational coefficients. */
function hasRationalTerms(e: Sx, names: readonly string[]): boolean {
  try {
    return sparseTerms(e, names, 'eigenvalues').every((t) => sxRational(t.c) !== null);
  } catch (error) {
    if (error instanceof RangeError) return false;
    throw error;
  }
}

/** The eigenvalues of a matrix with real symbols. */
function eigenvalues(A: readonly (readonly Sx[])[], caller: string): Eigenvalue[] {
  return splitPolynomial(characteristic(A)).flatMap(({ c, mult }) => {
    const { roots, unresolved } = polynomialRadicals(c);
    const out = roots.map((r): Eigenvalue => {
      const value = sxSimplify(r.value);
      const free = sxFreeSymbols(value).size > 0;
      const approx = free ? null : evaluateSx(value).re;
      return { value, mult: mult * r.mult, degree: c.length - 1, approx };
    });
    for (const { poly, mult: times } of unresolved) {
      const ints = poly.map(Number);
      if (!ints.every(Number.isSafeInteger)) {
        throw new RangeError(`${caller}: the eigenvalues have no exact expression`);
      }
      for (let k = 1; k < ints.length; k++) {
        const root = Root(ints, k);
        out.push({
          value: sxSym(root.toString()),
          mult: mult * times,
          degree: c.length - 1,
          approx: typeof root.value === 'number' ? root.value : root.value.re,
        });
      }
    }
    return out;
  });
}

/** Result of {@link symSvd}. */
export interface SymbolicSvdResult {
  /** The singular values, largest first when they are numbers. */
  values: string[];
  /**
   * The left singular vectors, as columns: `m` rows and `min(m, n)` columns. Null when the square of a
   * singular value is a root of an irreducible polynomial of degree 3 or more, or of degree 2 with
   * symbols: such vectors have no short exact form.
   */
  U: string[][] | null;
  /** The diagonal matrix of the singular values. */
  S: string[][];
  /** The right singular vectors, as columns: `n` rows and `min(m, n)` columns, or null as `U`. */
  V: string[][] | null;
}

/**
 * The singular value decomposition of a symbolic matrix (MATLAB `svd(sym)`): `A = U*S*V'` with exact
 * values, for `min(m, n)` singular values.
 *
 * The value for a square of degree 5 or more is written as `sqrt(Root([c0, c1, ...], k))`.
 *
 * @example
 * symSvd([[1, 2], [2, 4]]).values         // => ['5', '0']
 * symSvd([['a', 0], [0, 2]]).values       // => ['abs(a)', '2']
 */
export function symSvd(A: SymMatrixInput): SymbolicSvdResult {
  const caller = 'symSvd';
  const rows = readExactRows(A, caller).map((row) => row.map(sxSimplify));
  if (rows.length === 0 || rows[0].length === 0) {
    return { values: [], U: rows.map(() => []), S: [], V: [] };
  }
  const tall = rows.length >= rows[0].length;
  // Work with the smaller Gram matrix: the vectors on its side come from its eigenspaces.
  const B = tall ? rows : exactAdjoint(rows);
  const n = B[0].length;
  const gram = exactProduct(exactAdjoint(B), B);
  const spectrum = eigenvalues(gram, caller);
  if (spectrum.every((s) => s.approx !== null)) {
    spectrum.sort((a, b) => (b.approx ?? 0) - (a.approx ?? 0));
  }
  const rootOf = (value: Sx): Sx => (sxIsZero(value) ? SX_ZERO : realRootSx(value, 2));
  const diagonal = (list: readonly Sx[]): string[][] =>
    list.map((s, i) => list.map((_, j) => (i === j ? printSx(s) : '0')));
  if (spectrum.some((s) => s.degree > (s.approx === null ? 1 : 2))) {
    const list = spectrum.flatMap((s) => Array.from({ length: s.mult }, () => rootOf(s.value)));
    return { values: list.map(printSx), U: null, S: diagonal(list), V: null };
  }
  const near: Sx[][] = [];
  const values: Sx[] = [];
  for (const { value, mult } of spectrum) {
    const shifted = gram.map((row, i) => row.map((v, j) => (i === j ? sxSub(v, value) : v)));
    const space = orthogonalize(exactKernel(shifted));
    if (space.length !== mult) throw new RangeError(`${caller}: an eigenspace is incomplete`);
    const s = rootOf(value);
    for (const b of space) {
      near.push(normalized(b.v, b.squared));
      values.push(s);
    }
  }
  const product = exactProduct(B, columnsOf(near));
  const kept = values.flatMap((s, k) => (sxIsZeroNum(s) ? [] : [k]));
  const known = kept.map((k) => product.map((row) => sxSimplify(sxDiv(row[k], values[k]))));
  // A singular value of zero has no image: complete the basis.
  const all = orthogonalize([...known, ...exactIdentity(B.length)]).slice(known.length, n);
  const spare = all.map((b) => normalized(b.v, b.squared));
  const far = values.map((s) => (sxIsZeroNum(s) ? (spare.shift() ?? []) : (known.shift() ?? [])));
  const [left, right] = tall ? [far, near] : [near, far];
  return {
    values: values.map(printSx),
    U: writeRows(columnsOf(left)),
    S: diagonal(values),
    V: writeRows(columnsOf(right)),
  };
}

/**
 * The principal square root of a square symbolic matrix (MATLAB `sqrtm(sym)`).
 *
 * The root is the polynomial that interpolates the square root, with derivatives where the minimal
 * polynomial has multiple roots, at the eigenvalues of the matrix. So the matrix needs no basis of
 * eigenvectors.
 *
 * @throws RangeError when a multiple eigenvalue 0 leaves no square root, or when an eigenvalue has a
 *   degree above 2 over the entries
 *
 * @example
 * symSqrtm([[4, 1], [0, 9]]) // => [['2', '1/5'], ['0', '3']]
 * symSqrtm([['a', 1], [0, 'a']]) // => [['sqrt(a)', '1/(2*sqrt(a))'], ['0', 'sqrt(a)']]
 */
export function symSqrtm(A: SymMatrixInput): string[][] {
  const caller = 'symSqrtm';
  const rows = readExactRows(A, caller).map((row) => row.map(sxSimplify));
  const n = rows.length;
  if (n === 0) return [];
  if (rows[0].length !== n) throw notSquareError(`${caller}: matrix must be square`);
  const minus = (value: Sx): Sx[][] =>
    rows.map((row, i) => row.map((v, j) => (i === j ? sxSub(v, value) : v)));
  // Lower each multiplicity to the one in the minimal polynomial.
  const nodes: Sx[] = [];
  for (const { value, mult, degree } of eigenvalues(rows, caller)) {
    if (degree > 2) {
      throw new RangeError(`${caller}: an eigenvalue of degree ${degree} has no short square root`);
    }
    let power = exactIdentity(n);
    let k = 0;
    while (k < mult) {
      k++;
      power = exactProduct(power, minus(value));
      if (n - reduceRows(power).pivots.length === mult) break;
    }
    if (k > 1 && sxIsZero(value)) {
      throw new RangeError(`${caller}: the matrix has no square root`);
    }
    for (let i = 0; i < k; i++) nodes.push(sxIsZero(value) ? SX_ZERO : value);
  }
  // Divided differences; equal nodes are neighbours and use f^(k)/k! = binomial(1/2, k) x^(1/2-k).
  let table = nodes.map((x) => sxSqrt(x));
  const newton = [table[0]];
  let binomial: Sx = SX_ONE;
  for (let k = 1; k < nodes.length; k++) {
    binomial = sxMul(binomial, sxDiv(sxSub(SX_HALF, sxNum(k - 1)), sxNum(k)));
    table = table
      .slice(1)
      .map((v, i) =>
        nodes[i] === nodes[i + k]
          ? sxMul(binomial, sxPow(nodes[i], sxSub(SX_HALF, sxNum(k))))
          : sxSimplify(sxDiv(sxSub(v, table[i]), sxSub(nodes[i + k], nodes[i])))
      );
    newton.push(table[0]);
  }
  let out = exactIdentity(n).map((row) => row.map((v) => sxMul(v, newton[newton.length - 1])));
  for (let k = newton.length - 2; k >= 0; k--) {
    out = exactProduct(out, minus(nodes[k])).map((row, i) =>
      row.map((v, j) => (i === j ? sxAdd(v, newton[k]) : v))
    );
  }
  return out.map((row) => row.map((v) => printSx(sxSimplify(v))));
}

/** The largest of exact numbers, or `max(...)` when symbols decide. */
function largest(list: readonly Sx[], pick: 'max' | 'min' = 'max'): Sx {
  const different = [...new Map(list.map((e) => [e.key, e])).values()];
  if (different.length === 1) return different[0];
  if (different.some((e) => sxFreeSymbols(e).size > 0)) return sxCall(pick, ...different);
  const value = (e: Sx): number => evaluateSx(e).re;
  return different.reduce((a, b) => (value(a) >= value(b) === (pick === 'max') ? a : b));
}

/** The order of a norm: a number, an expression, `'fro'`, `Infinity` or `-Infinity`. */
export type SymNormOrder = SymInput | 'fro';

/**
 * The norm of a symbolic vector or matrix (MATLAB `norm(sym, p)`). Symbols stand for real numbers.
 *
 * @param A - A list of entries or a matrix; a matrix with one row or column is a vector
 * @param p - For a vector, any order: 2 (default), 1, `Infinity`, `-Infinity`, `'fro'`, or a number or
 *   expression. For a matrix 1, 2 (default), `Infinity` or `'fro'`.
 *
 * @example
 * symNorm(['a', 'b'])                 // => 'sqrt(a^2 + b^2)'
 * symNorm([[1, 2], [3, 4]], 'fro')    // => 'sqrt(30)'
 * symNorm([[1, 1], [0, 1]])           // => 'sqrt(sqrt(5)/2 + 3/2)'
 */
export function symNorm(A: SymArrayInput, p: SymNormOrder = 2): string {
  const caller = 'symNorm';
  const rows = readExactRows(A, caller);
  const all = rows.flat();
  if (all.length === 0) return '0';
  const squares = (): Sx =>
    sxSimplify(sxAdd(...all.map((v) => (sxHas(v, 'i') ? sxMul(v, conjugateSx(v)) : sxMul(v, v)))));
  const infinite = p === Infinity || p === 'inf' || p === 'Inf' || p === 'Infinity';
  if (p === 'fro') return printSx(sxSimplify(sxSqrt(squares())));
  if (rows.length === 1 || rows[0].length === 1) {
    if (infinite) return printSx(largest(all.map(absoluteValue)));
    if (p === -Infinity) return printSx(largest(all.map(absoluteValue), 'min'));
    const order = readEntry(p, caller, 'the order');
    const known = sxInteger(order);
    if (known === 2) return printSx(sxSimplify(sxSqrt(squares())));
    if (sxIsZeroNum(order)) throw new RangeError(`${caller}: the order must not be 0`);
    const sum = sxAdd(
      ...all.map((v) =>
        known !== null && known % 2 === 0 && !sxHas(v, 'i')
          ? sxPow(v, order)
          : sxPow(absoluteValue(v), order)
      )
    );
    return printSx(sxSimplify(sxPow(sum, sxPow(order, sxNum(-1)))));
  }
  const totals = (list: readonly (readonly Sx[])[]): string =>
    printSx(largest(list.map((v) => sxSimplify(sxAdd(...v.map(absoluteValue))))));
  if (infinite) return totals(rows);
  const order = typeof p === 'number' ? p : NaN;
  if (order === 1) return totals(columnsOf(rows));
  if (order !== 2) {
    throw new RangeError(`${caller}: the order of a matrix norm must be 1, 2, Infinity or 'fro'`);
  }
  const Ah = exactAdjoint(rows);
  const gram = rows.length < rows[0].length ? exactProduct(rows, Ah) : exactProduct(Ah, rows);
  const list = eigenvalues(gram, caller);
  if (list.every((e) => e.approx !== null)) {
    list.sort((a, b) => (b.approx ?? 0) - (a.approx ?? 0));
    return printSx(sxSimplify(sxSqrt(list[0].value)));
  }
  if (list.length === 2 && list[0].degree === 2) {
    // The two values differ in the sign of one square root: take the plus sign.
    const [p, q] = list.map((e) => e.value);
    const gap = sxSimplify(
      sxAdd(sxPow(sxSub(gram[0][0], gram[1][1]), sxNum(2)), sxMul(sxNum(4), gram[0][1], gram[1][0]))
    );
    if (gram.length === 2) {
      const sum = sxSimplify(sxAdd(p, q));
      return printSx(sxSimplify(sxSqrt(sxSimplify(sxMul(SX_HALF, sxAdd(sum, sxSqrt(gap)))))));
    }
  }
  return printSx(largest(list.map((e) => realRootSx(e.value, 2))));
}
