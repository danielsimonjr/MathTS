/**
 * Normal forms of a matrix of polynomials with rational coefficients (#1704): Wolfram
 * `PolynomialHermiteReduce`, `PolynomialHermiteDecomposition`, `PolynomialSmithReduce`,
 * `PolynomialSmithDecomposition` and `PopovDecomposition`. All arithmetic is exact.
 *
 * @packageDocumentation
 */

import { Fraction } from '@danielsimonjr/mathts-core';
import { hermiteForm, ringIdentity, smithForm } from './euclidean-forms.js';
import {
  formatPolynomial,
  POLYNOMIAL_RING,
  readPolynomialMatrix,
  type PolynomialMatrixInput,
  type PolynomialMatrixOptions,
  type RationalPolynomial,
} from './rational-polynomial.js';

/** Options that ask for lists of `Fraction` coefficients. */
export type CoefficientOutputOptions = PolynomialMatrixOptions & { output: 'coefficients' };

/** Entry of a result: text, or the ascending coefficients. */
export type PolynomialResultEntry = string | Fraction[];

/** Result of {@link PolynomialHermiteDecomposition}: `U · A = H`. */
export interface PolynomialHermiteResult<T extends PolynomialResultEntry = string> {
  /** Unimodular polynomial matrix (its determinant is a nonzero constant). */
  U: T[][];
  /** Row Hermite form: echelon, monic pivots, lower degrees above each pivot. */
  H: T[][];
}

/** Result of {@link PolynomialSmithDecomposition}: `U · A · V = S`. */
export interface PolynomialSmithResult<T extends PolynomialResultEntry = string> {
  /** Unimodular polynomial row transformation. */
  U: T[][];
  /** Diagonal form with monic invariant factors, each dividing the next. */
  S: T[][];
  /** Unimodular polynomial column transformation. */
  V: T[][];
}

/** Result of {@link PopovDecomposition}: `U · A = P`. */
export interface PopovDecompositionResult<T extends PolynomialResultEntry = string> {
  /** Unimodular polynomial matrix. */
  U: T[][];
  /** Popov form of the input. */
  P: T[][];
}

function write(
  data: RationalPolynomial[][],
  variable: string,
  options: PolynomialMatrixOptions | undefined
): PolynomialResultEntry[][] {
  const coefficients = options?.output === 'coefficients';
  return data.map((row) =>
    row.map((p) => (coefficients ? p.slice() : formatPolynomial(p, variable)))
  );
}

/**
 * Row Hermite form of a polynomial matrix, with its transformation (Wolfram
 * `PolynomialHermiteDecomposition`): `U · A = H`.
 *
 * `H` is in row echelon form, its pivots are monic, and each entry above a pivot has a lower
 * degree than the pivot. `H` is unique; `U` is unimodular.
 *
 * @param A - An `m × n` matrix. An entry is text in one variable (`'x^2 - 1/2'`), a constant, or
 *   the ascending coefficients.
 * @param options - `{ variable, output }`; `output: 'coefficients'` gives lists of `Fraction`s.
 * @returns `{ U, H }`.
 * @example
 * PolynomialHermiteDecomposition([['x', '1'], ['x^2', '0']]).H // [['x', '1'], ['0', 'x']]
 */
export function PolynomialHermiteDecomposition(
  A: PolynomialMatrixInput,
  options: CoefficientOutputOptions
): PolynomialHermiteResult<Fraction[]>;
export function PolynomialHermiteDecomposition(
  A: PolynomialMatrixInput,
  options?: PolynomialMatrixOptions
): PolynomialHermiteResult;
export function PolynomialHermiteDecomposition(
  A: PolynomialMatrixInput,
  options?: PolynomialMatrixOptions
): PolynomialHermiteResult<PolynomialResultEntry> {
  const M = readPolynomialMatrix('PolynomialHermiteDecomposition', A, options);
  const { U, H } = hermiteForm(POLYNOMIAL_RING, M.data);
  return { U: write(U, M.variable, options), H: write(H, M.variable, options) };
}

/**
 * Row Hermite form of a polynomial matrix (Wolfram `PolynomialHermiteReduce`): the `H` of
 * {@link PolynomialHermiteDecomposition}.
 *
 * @param A - An `m × n` polynomial matrix.
 * @param options - `{ variable, output }`.
 * @returns The Hermite form.
 */
export function PolynomialHermiteReduce(
  A: PolynomialMatrixInput,
  options: CoefficientOutputOptions
): Fraction[][][];
export function PolynomialHermiteReduce(
  A: PolynomialMatrixInput,
  options?: PolynomialMatrixOptions
): string[][];
export function PolynomialHermiteReduce(
  A: PolynomialMatrixInput,
  options?: PolynomialMatrixOptions
): PolynomialResultEntry[][] {
  const M = readPolynomialMatrix('PolynomialHermiteReduce', A, options);
  return write(hermiteForm(POLYNOMIAL_RING, M.data).H, M.variable, options);
}

/**
 * Smith form of a polynomial matrix, with its transformations (Wolfram
 * `PolynomialSmithDecomposition`): `U · A · V = S`. The diagonal of `S` holds the monic invariant
 * factors, and each one divides the next. `S` is unique.
 *
 * @param A - An `m × n` polynomial matrix.
 * @param options - `{ variable, output }`.
 * @returns `{ U, S, V }`.
 */
export function PolynomialSmithDecomposition(
  A: PolynomialMatrixInput,
  options: CoefficientOutputOptions
): PolynomialSmithResult<Fraction[]>;
export function PolynomialSmithDecomposition(
  A: PolynomialMatrixInput,
  options?: PolynomialMatrixOptions
): PolynomialSmithResult;
export function PolynomialSmithDecomposition(
  A: PolynomialMatrixInput,
  options?: PolynomialMatrixOptions
): PolynomialSmithResult<PolynomialResultEntry> {
  const M = readPolynomialMatrix('PolynomialSmithDecomposition', A, options);
  const { U, S, V } = smithForm(POLYNOMIAL_RING, M.data);
  return {
    U: write(U, M.variable, options),
    S: write(S, M.variable, options),
    V: write(V, M.variable, options),
  };
}

/**
 * Smith form of a polynomial matrix (Wolfram `PolynomialSmithReduce`): the `S` of
 * {@link PolynomialSmithDecomposition}.
 *
 * @param A - An `m × n` polynomial matrix.
 * @param options - `{ variable, output }`.
 * @returns The Smith form.
 * @example
 * PolynomialSmithReduce([['x', '0'], ['0', 'x + 1']]) // [['1', '0'], ['0', 'x^2 + x']]
 */
export function PolynomialSmithReduce(
  A: PolynomialMatrixInput,
  options: CoefficientOutputOptions
): Fraction[][][];
export function PolynomialSmithReduce(
  A: PolynomialMatrixInput,
  options?: PolynomialMatrixOptions
): string[][];
export function PolynomialSmithReduce(
  A: PolynomialMatrixInput,
  options?: PolynomialMatrixOptions
): PolynomialResultEntry[][] {
  const M = readPolynomialMatrix('PolynomialSmithReduce', A, options);
  return write(smithForm(POLYNOMIAL_RING, M.data).S, M.variable, options);
}

/** The column of the last entry of maximal degree in a row, or -1 for a zero row. */
function leadingPosition(row: readonly RationalPolynomial[]): number {
  let best = -1;
  for (let j = 0; j < row.length; j++) {
    if (row[j].length > 0 && (best < 0 || row[j].length >= row[best].length)) best = j;
  }
  return best;
}

/**
 * Popov form by the Mulders-Storjohann algorithm: simple transformations make the leading
 * positions distinct (weak Popov form); then each column of a leading entry is reduced.
 */
function popovForm(A: RationalPolynomial[][]): {
  U: RationalPolynomial[][];
  P: RationalPolynomial[][];
} {
  const ring = POLYNOMIAL_RING;
  let P = A.map((row) => row.slice());
  let U = ringIdentity(ring, P.length);
  const subtract = (i: number, j: number, q: RationalPolynomial): void => {
    P[i] = P[i].map((x, c) => ring.subMul(x, q, P[j][c]));
    U[i] = U[i].map((x, c) => ring.subMul(x, q, U[j][c]));
  };
  // Cancel the leading term of the higher row of a pair with equal leading positions.
  for (let changed = true; changed;) {
    changed = false;
    const owner = new Map<number, number>();
    for (let i = 0; i < P.length; i++) {
      const at = leadingPosition(P[i]);
      if (at < 0) continue;
      const other = owner.get(at);
      if (other === undefined) {
        owner.set(at, i);
        continue;
      }
      const [high, low] = P[i][at].length >= P[other][at].length ? [i, other] : [other, i];
      const shift = P[high][at].length - P[low][at].length;
      const factor = P[high][at][P[high][at].length - 1].divide(P[low][at][P[low][at].length - 1]);
      const term = new Array<Fraction>(shift).fill(new Fraction(0n, 1n));
      subtract(high, low, [...term, factor]);
      changed = true;
      break;
    }
  }
  // Monic leading entries.
  for (let i = 0; i < P.length; i++) {
    const at = leadingPosition(P[i]);
    if (at < 0) continue;
    const unit = ring.normalizingUnit(P[i][at]);
    P[i] = P[i].map((x) => ring.mul(unit, x));
    U[i] = U[i].map((x) => ring.mul(unit, x));
  }
  // In a column with a leading entry, every other entry gets a lower degree. A quotient by the
  // leading entry of a row with a lower degree keeps the leading position of the reduced row.
  for (let changed = true; changed;) {
    changed = false;
    for (let j = 0; j < P.length; j++) {
      const at = leadingPosition(P[j]);
      if (at < 0) continue;
      for (let i = 0; i < P.length; i++) {
        if (i === j || P[i][at].length < P[j][at].length) continue;
        subtract(i, j, ring.quotient(P[i][at], P[j][at]));
        changed = true;
      }
    }
  }
  // Rows by degree, then by leading position; zero rows last.
  const order = P.map((row, i) => {
    const at = leadingPosition(row);
    return { i, at, degree: at < 0 ? Infinity : row[at].length };
  }).sort((a, b) => (a.degree === b.degree ? a.at - b.at || a.i - b.i : a.degree - b.degree));
  P = order.map(({ i }) => P[i]);
  U = order.map(({ i }) => U[i]);
  return { U, P };
}

/**
 * Popov form of a polynomial matrix, with its transformation (Wolfram `PopovDecomposition`):
 * `U · A = P`.
 *
 * The pivot of a row is its last entry of maximal degree. In `P` the pivots are in distinct
 * columns and monic, every other entry in the column of a pivot has a lower degree than the pivot,
 * the rows are in order of degree and then of pivot column, and zero rows are last. `P` is unique,
 * and its rows have the least degrees among all bases of the row module of `A`.
 *
 * @param A - An `m × n` polynomial matrix.
 * @param options - `{ variable, output }`.
 * @returns `{ U, P }`.
 */
export function PopovDecomposition(
  A: PolynomialMatrixInput,
  options: CoefficientOutputOptions
): PopovDecompositionResult<Fraction[]>;
export function PopovDecomposition(
  A: PolynomialMatrixInput,
  options?: PolynomialMatrixOptions
): PopovDecompositionResult;
export function PopovDecomposition(
  A: PolynomialMatrixInput,
  options?: PolynomialMatrixOptions
): PopovDecompositionResult<PolynomialResultEntry> {
  const M = readPolynomialMatrix('PopovDecomposition', A, options);
  const { U, P } = popovForm(M.data);
  return { U: write(U, M.variable, options), P: write(P, M.variable, options) };
}
