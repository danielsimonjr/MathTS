/**
 * Canonical forms of a square matrix under similarity (#1704): Wolfram `FrobeniusReduce`,
 * `FrobeniusDecomposition` and `JordanReduce`.
 *
 * The space is split into cyclic subspaces with exact rational arithmetic, so the block structure
 * does not depend on a tolerance. A decimal number is read by its
 * shortest decimal text: `0.1` means one tenth.
 *
 * @packageDocumentation
 */

import { Complex, Fraction } from '@danielsimonjr/mathts-core';
import { eig } from '../eigen/eig.js';
import {
  exactConstant,
  POLYNOMIAL_RING,
  rationalPolynomialQuotient,
  type RationalPolynomial,
} from './rational-polynomial.js';
import {
  COMPLEX_FIELD,
  fieldMultiply,
  RATIONAL_FIELD,
  readSquareFieldMatrix,
  reducedEchelon,
  writeRational,
  type ComplexFieldValue,
  type ExactMatrixEntry,
  type ExactMatrixInput,
} from './scalar-field.js';

/** Result of {@link FrobeniusDecomposition}: `A · S = S · F`. */
export interface FrobeniusDecompositionResult<T extends ExactMatrixEntry = number> {
  /** Invertible similarity matrix. */
  S: T[][];
  /** Frobenius (rational canonical) form. */
  F: T[][];
}

/** Read a real matrix as exact rationals. */
function readRational(fn: string, A: unknown): { data: Fraction[][]; numeric: boolean } {
  const M = readSquareFieldMatrix(fn, A);
  if (M.exact) return { data: M.data, numeric: M.numeric };
  if (M.complex) throw new TypeError(`${fn}: the matrix must be real`);
  return { data: M.data.map((row) => row.map((z) => exactConstant(fn, z.re))), numeric: true };
}

/** The invariant factors, each dividing the next, and a generator of each cyclic subspace. */
interface CyclicDecomposition {
  factors: RationalPolynomial[];
  generators: Fraction[][];
}

/** The Krylov vectors `v, Av, ...` up to the first dependent one, and the monic relation. */
function krylov(
  A: Fraction[][],
  v: Fraction[]
): { vectors: Fraction[][]; relation: RationalPolynomial } {
  const F = RATIONAL_FIELD;
  const vectors: Fraction[][] = [];
  // Echelon rows [reduced vector | its combination of the Krylov vectors].
  const rows: { pivot: number; vector: Fraction[]; combination: Fraction[] }[] = [];
  let current = v;
  for (;;) {
    let vector = current;
    const combination = [...vectors.map(() => F.zero), F.one];
    for (const row of rows) {
      const f = vector[row.pivot];
      if (F.isZero(f)) continue;
      vector = vector.map((x, i) =>
        F.isZero(row.vector[i]) ? x : F.sub(x, F.mul(f, row.vector[i]))
      );
      row.combination.forEach((c, i) => {
        combination[i] = F.sub(combination[i], F.mul(f, c));
      });
    }
    const pivot = vector.findIndex((x) => !F.isZero(x));
    if (pivot < 0) return { vectors, relation: combination };
    const p = vector[pivot];
    rows.push({
      pivot,
      vector: vector.map((x) => F.div(x, p)),
      combination: combination.map((x) => F.div(x, p)),
    });
    vectors.push(current);
    current = applyMatrix(A, current);
  }
}

/** Whether `p(A) = 0`. */
function annihilates(p: RationalPolynomial, A: Fraction[][]): boolean {
  const F = RATIONAL_FIELD;
  return A.every((_, j) => {
    let v = A.map(() => F.zero);
    for (let k = p.length - 1; k >= 0; k--) {
      v = applyMatrix(A, v);
      v[j] = v[j].add(p[k]);
    }
    return v.every((x) => F.isZero(x));
  });
}

/**
 * Split the space into cyclic subspaces, from the largest invariant factor down.
 *
 * A vector `v` whose relation annihilates `A` generates a subspace of the minimal polynomial `p`,
 * of degree `d`. With a functional `w` for which `w Aⁱ v` is 0 for `i < d - 1` and 1 for
 * `i = d - 1`, the vectors `u` with `w Aⁱ u = 0` for `i < d` are an invariant complement.
 */
function cyclicDecomposition(input: Fraction[][]): CyclicDecomposition {
  const F = RATIONAL_FIELD;
  const factors: RationalPolynomial[] = [];
  const generators: Fraction[][] = [];
  let A = input;
  // The columns of `basis` are the current subspace in the original coordinates.
  let basis = A.map((_, i) => A.map((_, j) => (i === j ? F.one : F.zero)));
  while (A.length > 0) {
    const n = A.length;
    // The vectors (1, t, t², ...) meet each proper subspace for fewer than n values of t, and
    // only finitely many subspaces hold the vectors with a smaller relation. So a t exists.
    let found = krylov(
      A,
      A.map((_, i) => (i === 0 ? F.one : F.zero))
    );
    for (let t = 1; found.vectors.length < n && !annihilates(found.relation, A); t++) {
      const step = new Fraction(t, 1);
      let entry = F.one;
      found = krylov(
        A,
        A.map(() => {
          const x = entry;
          entry = entry.multiply(step);
          return x;
        })
      );
    }
    const { vectors, relation } = found;
    const d = vectors.length;
    factors.unshift(relation);
    generators.unshift(applyMatrix(basis, vectors[0]));
    if (d === n) break;
    // Solve w · vectors[i] = (i === d - 1), for one w.
    const system = vectors.map((v, i) => [...v, i === d - 1 ? F.one : F.zero]);
    const solved = reducedEchelon(F, system, n + 1, 0);
    let w = new Array<Fraction>(n).fill(F.zero);
    solved.pivots.forEach((c, r) => {
      w[c] = solved.R[r][n];
    });
    const conditions: Fraction[][] = [];
    for (let i = 0; i < d; i++) {
      conditions.push(w);
      const next = new Array<Fraction>(n).fill(F.zero);
      for (let r = 0; r < n; r++) {
        if (F.isZero(w[r])) continue;
        for (let c = 0; c < n; c++) next[c] = next[c].add(w[r].multiply(A[r][c]));
      }
      w = next;
    }
    const { R, pivots } = reducedEchelon(F, conditions, n, 0);
    const free = A.map((_, c) => c).filter((c) => !pivots.includes(c));
    // Column k of N is the null vector of free column k, so the free rows of N are the identity.
    const N = A.map((_, i) => {
      const r = pivots.indexOf(i);
      return free.map((c) => (r >= 0 ? R[r][c].negate() : c === i ? F.one : F.zero));
    });
    const AN = fieldMultiply(F, A, N);
    A = free.map((c) => AN[c]);
    basis = fieldMultiply(F, basis, N);
  }
  return { factors, generators };
}

function applyMatrix(A: Fraction[][], v: Fraction[]): Fraction[] {
  return A.map((row) => row.reduce((s, x, j) => s.add(x.multiply(v[j])), RATIONAL_FIELD.zero));
}

/** Block diagonal companion matrices: ones below the diagonal, negated coefficients on the right. */
function companionBlocks(factors: RationalPolynomial[], n: number): Fraction[][] {
  const F = Array.from({ length: n }, () => new Array<Fraction>(n).fill(RATIONAL_FIELD.zero));
  let at = 0;
  for (const p of factors) {
    const size = p.length - 1;
    for (let i = 0; i < size; i++) {
      if (i > 0) F[at + i][at + i - 1] = RATIONAL_FIELD.one;
      F[at + i][at + size - 1] = p[i].negate();
    }
    at += size;
  }
  return F;
}

/**
 * The Frobenius form of a square matrix (Wolfram `FrobeniusReduce`), also called the rational
 * canonical form: block diagonal, with the companion matrix of each invariant factor. Each
 * invariant factor divides the next, so the last block belongs to the minimal polynomial.
 *
 * A companion block has ones below its diagonal and the negated coefficients in its last column.
 * Two matrices are similar exactly when their Frobenius forms are equal.
 *
 * @param A - A square matrix of numbers, bigints or `Fraction`s. The computation is exact; a
 *   decimal number is read by its shortest decimal text.
 * @returns The Frobenius form: numbers for number input, else `Fraction`s.
 * @example
 * FrobeniusReduce([[2, 0], [0, 3]]) // [[0, -6], [1, 5]]
 */
export function FrobeniusReduce(A: readonly (readonly number[])[]): number[][];
export function FrobeniusReduce(A: ExactMatrixInput): ExactMatrixEntry[][];
export function FrobeniusReduce(A: ExactMatrixInput): ExactMatrixEntry[][] {
  const { data, numeric } = readRational('FrobeniusReduce', A);
  return writeRational(companionBlocks(cyclicDecomposition(data).factors, data.length), numeric);
}

/**
 * The Frobenius form of a square matrix with its similarity matrix (Wolfram
 * `FrobeniusDecomposition`): `A = S · F · S⁻¹`, where `F` is `FrobeniusReduce(A)`.
 *
 * @param A - A square matrix of numbers, bigints or `Fraction`s.
 * @returns `{ S, F }`. `S` is not unique.
 */
export function FrobeniusDecomposition(
  A: readonly (readonly number[])[]
): FrobeniusDecompositionResult;
export function FrobeniusDecomposition(
  A: ExactMatrixInput
): FrobeniusDecompositionResult<ExactMatrixEntry>;
export function FrobeniusDecomposition(
  A: ExactMatrixInput
): FrobeniusDecompositionResult<ExactMatrixEntry> {
  const { data, numeric } = readRational('FrobeniusDecomposition', A);
  const n = data.length;
  const { factors, generators } = cyclicDecomposition(data);
  const columns: Fraction[][] = [];
  factors.forEach((p, i) => {
    let v = generators[i];
    for (let k = 0; k < p.length - 1; k++) {
      columns.push(v);
      if (k < p.length - 2) v = applyMatrix(data, v);
    }
  });
  const S = Array.from({ length: n }, (_, i) => columns.map((c) => c[i]));
  return {
    S: writeRational(S, numeric),
    F: writeRational(companionBlocks(factors, n), numeric),
  };
}

/** Monic greatest common divisor over the rationals. */
function polynomialGcd(a: RationalPolynomial, b: RationalPolynomial): RationalPolynomial {
  const ring = POLYNOMIAL_RING;
  let x = a;
  let y = b;
  while (!ring.isZero(y)) {
    const rest = ring.subMul(x, rationalPolynomialQuotient(x, y), y);
    x = y;
    y = ring.isZero(rest) ? rest : ring.mul(ring.normalizingUnit(rest), rest);
  }
  return ring.mul(ring.normalizingUnit(x), x);
}

function derivative(p: RationalPolynomial): RationalPolynomial {
  return p.slice(1).map((c, i) => c.multiply(new Fraction(i + 1, 1)));
}

/** Yun's squarefree factorization: `p = q_1 q_2^2 q_3^3 ...`; entry `k` of the result is `q_(k+1)`. */
function squarefreeParts(p: RationalPolynomial): RationalPolynomial[] {
  const ring = POLYNOMIAL_RING;
  const parts: RationalPolynomial[] = [];
  const dp = derivative(p);
  const a0 = polynomialGcd(p, dp);
  let b = rationalPolynomialQuotient(p, a0);
  let d = ring.subMul(rationalPolynomialQuotient(dp, a0), ring.one, derivative(b));
  while (b.length > 1) {
    const a = ring.isZero(d) ? b : polynomialGcd(b, d);
    parts.push(a);
    b = rationalPolynomialQuotient(b, a);
    d = ring.subMul(rationalPolynomialQuotient(d, a), ring.one, derivative(b));
  }
  return parts;
}

/** The roots of a squarefree polynomial: companion eigenvalues, then Newton steps. */
function simpleRoots(p: RationalPolynomial): ComplexFieldValue[] {
  const F = COMPLEX_FIELD;
  const degree = p.length - 1;
  if (degree === 1) return [{ re: p[0].negate().divide(p[1]).toNumber(), im: 0 }];
  const c = p.map((x) => x.toNumber());
  const companion = Array.from({ length: degree }, (_, i) =>
    Array.from({ length: degree }, (_, j) =>
      j === degree - 1 ? -c[i] / c[degree] : i === j + 1 ? 1 : 0
    )
  );
  return eig(companion, { computeVectors: false }).values.map((value) => {
    let z: ComplexFieldValue = { re: value.re, im: value.im };
    // An integer root is exact when the polynomial vanishes there exactly.
    if (Math.abs(z.im) < 1e-6 && Math.abs(z.re) < 2 ** 53) {
      const integer = new Fraction(BigInt(Math.round(z.re)), 1n);
      const at = p.reduceRight((s, x) => s.multiply(integer).add(x), RATIONAL_FIELD.zero);
      if (at.numerator === 0n && Math.abs(z.re - Math.round(z.re)) < 1e-6) {
        return { re: Math.round(z.re), im: 0 };
      }
    }
    for (let step = 0; step < 3; step++) {
      let f = F.zero;
      let df = F.zero;
      for (let k = degree; k >= 0; k--) {
        df = F.add(F.mul(df, z), f);
        f = F.add(F.mul(f, z), { re: c[k], im: 0 });
      }
      if (F.isZero(df)) break;
      const dz = F.div(f, df);
      if (!(F.size(dz) < 1e-3 * Math.max(1, F.size(z)))) break;
      z = F.sub(z, dz);
    }
    return value.im === 0 ? { re: z.re, im: 0 } : z;
  });
}

/**
 * The Jordan form of a square matrix (Wolfram `JordanReduce`): the `J` of
 * `A = P · J · P⁻¹`, with ones above the diagonal inside a block.
 *
 * The sizes of the blocks are exact: they come from the invariant factors of `A` over the
 * rationals. Only an irrational or complex eigenvalue is rounded. A decimal number is read by its
 * shortest decimal text, so a matrix with rounding errors has the form of the rounded matrix; for
 * such a matrix use `JordanDecomposition`, which merges close eigenvalues.
 *
 * The blocks are in order of the real part of their eigenvalue, then of its imaginary part, then
 * of decreasing size.
 *
 * @param A - A square matrix of numbers, bigints or `Fraction`s.
 * @returns The Jordan form. The entries are numbers when every eigenvalue is real, else `Complex`.
 * @example
 * JordanReduce([[5, 4], [-1, 1]]) // [[3, 1], [0, 3]]
 */
export function JordanReduce(A: ExactMatrixInput): number[][] | Complex[][] {
  const { data } = readRational('JordanReduce', A);
  const n = data.length;
  const blocks: { value: ComplexFieldValue; size: number }[] = [];
  const known: ComplexFieldValue[] = [];
  // From the minimal polynomial down: a later factor divides it, so its roots are known.
  for (const p of cyclicDecomposition(data).factors.reverse()) {
    squarefreeParts(p).forEach((part, k) => {
      if (part.length < 2) return;
      for (const root of simpleRoots(part)) {
        let value = known.find(
          (z) =>
            COMPLEX_FIELD.size(COMPLEX_FIELD.sub(z, root)) <=
            1e-10 * Math.max(1, COMPLEX_FIELD.size(root))
        );
        if (value === undefined) known.push((value = root));
        blocks.push({ value, size: k + 1 });
      }
    });
  }
  blocks.sort((a, b) => a.value.re - b.value.re || a.value.im - b.value.im || b.size - a.size);
  const J = Array.from({ length: n }, () =>
    new Array<ComplexFieldValue>(n).fill(COMPLEX_FIELD.zero)
  );
  let at = 0;
  for (const { value, size } of blocks) {
    for (let i = 0; i < size; i++) {
      J[at + i][at + i] = value;
      if (i + 1 < size) J[at + i][at + i + 1] = COMPLEX_FIELD.one;
    }
    at += size;
  }
  return blocks.some(({ value }) => value.im !== 0)
    ? J.map((row) => row.map((z) => new Complex(z.re, z.im)))
    : J.map((row) => row.map((z) => z.re));
}
