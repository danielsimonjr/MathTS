/**
 * Matrices over a field, exact or floating point (#1704).
 *
 * A matrix whose entries are integers, bigints or `Fraction`s is computed exactly over the
 * rationals. A matrix with any other number is computed in complex floating point, where an entry
 * below a tolerance counts as zero. One elimination serves both.
 *
 * @packageDocumentation
 */

import { Complex, Fraction } from '@danielsimonjr/mathts-core';
import { notSquareError } from '@danielsimonjr/mathts-core/internal';
import {
  parseMatrix,
  typeNameOf,
  type ComplexOrRealMatrixInput,
} from '../special-matrices/matrix-input.js';

/** An exact scalar: an integer number, a bigint or a `Fraction`. */
export type ExactScalar = number | bigint | Fraction;

/** Input of the exact decompositions: an exact matrix, or a real or complex numeric matrix. */
export type ExactMatrixInput = ComplexOrRealMatrixInput | ReadonlyArray<readonly ExactScalar[]>;

/** An entry of a result: `number` for number input, `Fraction` for exact input, else `Complex`. */
export type ExactMatrixEntry = number | Fraction | Complex;

/** The operations that the eliminations need. */
export interface ScalarField<T> {
  readonly zero: T;
  readonly one: T;
  add(a: T, b: T): T;
  sub(a: T, b: T): T;
  mul(a: T, b: T): T;
  div(a: T, b: T): T;
  /** Complex conjugate; the identity for the rationals. */
  conj(a: T): T;
  /** Test for exact zero. */
  isZero(a: T): boolean;
  /** Size for the choice of a pivot; exact fields give 0 or 1. */
  size(a: T): number;
}

/** A complex number as a plain pair. */
export interface ComplexFieldValue {
  /** Real part. */
  re: number;
  /** Imaginary part. */
  im: number;
}

/** The rationals. */
export const RATIONAL_FIELD: ScalarField<Fraction> = {
  zero: /* @__PURE__ */ new Fraction(0n, 1n),
  one: /* @__PURE__ */ new Fraction(1n, 1n),
  add: (a, b) => a.add(b),
  sub: (a, b) => a.subtract(b),
  mul: (a, b) => a.multiply(b),
  div: (a, b) => a.divide(b),
  conj: (a) => a,
  isZero: (a) => a.numerator === 0n,
  size: (a) => (a.numerator === 0n ? 0 : 1),
};

/** Complex floating point. */
export const COMPLEX_FIELD: ScalarField<ComplexFieldValue> = {
  zero: { re: 0, im: 0 },
  one: { re: 1, im: 0 },
  add: (a, b) => ({ re: a.re + b.re, im: a.im + b.im }),
  sub: (a, b) => ({ re: a.re - b.re, im: a.im - b.im }),
  mul: (a, b) => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re }),
  div: (a, b) => {
    if (b.im === 0) return { re: a.re / b.re, im: a.im / b.re };
    const s = Math.max(Math.abs(b.re), Math.abs(b.im));
    const br = b.re / s;
    const bi = b.im / s;
    const d = (br * br + bi * bi) * s;
    return { re: (a.re * br + a.im * bi) / d, im: (a.im * br - a.re * bi) / d };
  },
  conj: (a) => ({ re: a.re, im: -a.im }),
  isZero: (a) => a.re === 0 && a.im === 0,
  size: (a) => Math.hypot(a.re, a.im),
};

/** A matrix read for the exact decompositions. */
export type FieldMatrix =
  | {
      exact: true;
      rows: number;
      cols: number;
      data: Fraction[][];
      /** Whether the results are numbers (every input entry was a number). */
      numeric: boolean;
    }
  | { exact: false; rows: number; cols: number; data: ComplexFieldValue[][]; complex: boolean };

function isExactScalar(x: unknown): x is bigint | Fraction {
  return typeof x === 'bigint' || x instanceof Fraction;
}

function toRational(fn: string, x: unknown): Fraction {
  if (x instanceof Fraction) return x;
  if (typeof x === 'bigint') return new Fraction(x, 1n);
  if (typeof x === 'number') {
    if (!Number.isInteger(x)) {
      throw new TypeError(
        `${fn}: a matrix with Fraction or bigint entries needs integers for its numbers, got ${x}`
      );
    }
    return new Fraction(x, 1);
  }
  throw new TypeError(`${fn}: cannot read ${typeNameOf(x)} as an exact entry`);
}

/** Read a matrix: exact over the rationals when every entry is an integer or a `Fraction`. */
export function readFieldMatrix(fn: string, input: unknown): FieldMatrix {
  if (Array.isArray(input) && input.some((row) => Array.isArray(row) && row.some(isExactScalar))) {
    const cols = Array.isArray(input[0]) ? input[0].length : 0;
    const data = input.map((row: unknown, i): Fraction[] => {
      if (!Array.isArray(row)) throw new TypeError(`${fn}: matrix row ${i} is not an Array`);
      if (row.length !== cols) {
        throw new TypeError(
          `${fn}: jagged matrix at row ${i} (length ${row.length}, expected ${cols})`
        );
      }
      return row.map((x: unknown) => toRational(fn, x));
    });
    return { exact: true, rows: data.length, cols, data, numeric: false };
  }
  const M = parseMatrix(fn, input);
  let integers = !M.isComplex;
  for (let i = 0; i < M.re.length; i++) {
    for (let j = 0; j < M.cols; j++) {
      const x = M.re[i][j];
      if (!Number.isFinite(x) || (M.im && !Number.isFinite(M.im[i][j]))) {
        throw new RangeError(`${fn}: matrix entry (${i}, ${j}) must be finite`);
      }
      if (!Number.isSafeInteger(x)) integers = false;
    }
  }
  if (integers) {
    return {
      exact: true,
      rows: M.rows,
      cols: M.cols,
      data: M.re.map((row) => row.map((x) => new Fraction(x, 1))),
      numeric: true,
    };
  }
  return {
    exact: false,
    rows: M.rows,
    cols: M.cols,
    data: M.re.map((row, i) => row.map((re, j) => ({ re, im: M.im ? M.im[i][j] : 0 }))),
    complex: M.isComplex,
  };
}

/** Read a square matrix; see {@link readFieldMatrix}. */
export function readSquareFieldMatrix(fn: string, input: unknown): FieldMatrix {
  const M = readFieldMatrix(fn, input);
  if (M.rows !== M.cols) {
    throw notSquareError(`${fn}: matrix must be square (got ${M.rows}×${M.cols})`);
  }
  return M;
}

/** Write rational entries as numbers or as `Fraction`s. */
export function writeRational(data: Fraction[][], numeric: boolean): ExactMatrixEntry[][] {
  return numeric ? data.map((row) => row.map((x) => x.toNumber())) : data;
}

/** Write complex entries as numbers (for a real problem) or as `Complex` values. */
export function writeComplex(data: ComplexFieldValue[][], complex: boolean): ExactMatrixEntry[][] {
  return data.map((row) => row.map((z) => (complex ? new Complex(z.re, z.im) : z.re)));
}

/** The largest entry size of a matrix. */
export function largestEntry<T>(F: ScalarField<T>, A: readonly (readonly T[])[]): number {
  let best = 0;
  for (const row of A) for (const x of row) best = Math.max(best, F.size(x));
  return best;
}

/** `m × n` product over a field. The inner size comes from `B`. */
export function fieldMultiply<T>(
  F: ScalarField<T>,
  A: readonly (readonly T[])[],
  B: readonly (readonly T[])[]
): T[][] {
  const n = B.length === 0 ? 0 : B[0].length;
  return A.map((row) => {
    const out = new Array<T>(n).fill(F.zero);
    for (let k = 0; k < row.length; k++) {
      if (F.isZero(row[k])) continue;
      for (let j = 0; j < n; j++) out[j] = F.add(out[j], F.mul(row[k], B[k][j]));
    }
    return out;
  });
}

/** Reduced row echelon form, with the pivot columns. Entries of size at most `tol` become zero. */
export function reducedEchelon<T>(
  F: ScalarField<T>,
  A: readonly (readonly T[])[],
  cols: number,
  tol: number
): { R: T[][]; pivots: number[] } {
  const R = A.map((row) => row.slice());
  const pivots: number[] = [];
  let r = 0;
  for (let c = 0; c < cols && r < R.length; c++) {
    let best = r;
    for (let i = r + 1; i < R.length; i++) if (F.size(R[i][c]) > F.size(R[best][c])) best = i;
    if (F.size(R[best][c]) <= tol) {
      for (let i = r; i < R.length; i++) R[i][c] = F.zero;
      continue;
    }
    [R[r], R[best]] = [R[best], R[r]];
    const p = R[r][c];
    R[r] = R[r].map((x, j) => (j < c ? F.zero : j === c ? F.one : F.div(x, p)));
    for (let i = 0; i < R.length; i++) {
      if (i === r || F.isZero(R[i][c])) continue;
      const f = R[i][c];
      for (let j = c; j < cols; j++) R[i][j] = F.sub(R[i][j], F.mul(f, R[r][j]));
      R[i][c] = F.zero;
    }
    pivots.push(c);
    r++;
  }
  return { R, pivots };
}

/** The inverse of a square matrix, or `null` when a pivot is at most `tol`. */
export function fieldInverse<T>(
  F: ScalarField<T>,
  A: readonly (readonly T[])[],
  tol: number
): T[][] | null {
  const n = A.length;
  const wide = A.map((row, i) => [...row, ...row.map((_, j) => (i === j ? F.one : F.zero))]);
  for (let c = 0; c < n; c++) {
    let best = c;
    for (let i = c + 1; i < n; i++) if (F.size(wide[i][c]) > F.size(wide[best][c])) best = i;
    if (F.size(wide[best][c]) <= tol) return null;
    [wide[c], wide[best]] = [wide[best], wide[c]];
    const p = wide[c][c];
    wide[c] = wide[c].map((x) => F.div(x, p));
    for (let i = 0; i < n; i++) {
      if (i === c || F.isZero(wide[i][c])) continue;
      const f = wide[i][c];
      wide[i] = wide[i].map((x, j) => F.sub(x, F.mul(f, wide[c][j])));
    }
  }
  return wide.map((row) => row.slice(n));
}
