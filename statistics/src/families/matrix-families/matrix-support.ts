import { notSquareError } from '@danielsimonjr/mathts-core/internal';
import { type SampleWithRng, type f64 } from '../types.js';
import { _resolveUniformRng } from '../sampling.js';
import {
  choleskyFactor,
  solveLowerTriangular,
  validateSpatialMatrix,
} from '../../spatial-clustering/validation.js';

/** A real matrix as an array of rows. */
export type MatrixRows = number[][];

/** The sampler of a matrix law: one matrix, or an array of `n` matrices. */
export interface MatrixSampler<M = MatrixRows> {
  (rng: SampleWithRng): M;
  (rng: SampleWithRng, n: number): M[];
}

/** A distribution of matrices. */
export interface MatrixVariateDistribution {
  /** Probability density of a matrix. */
  pdf: (x: readonly (readonly number[])[]) => f64;
  /** Log density of a matrix. */
  logpdf: (x: readonly (readonly number[])[]) => f64;
  /** Differential entropy in nats. */
  entropy: () => f64;
  /** Mean matrix (`NaN` entries where it does not exist). */
  readonly mean: MatrixRows;
  /** Mode. */
  readonly mode: MatrixRows;
  /** Variance of each entry. */
  readonly variance: MatrixRows;
  /** Seeded sampling with a `Generator` or a uniform `() => number` source. */
  sampleWith: MatrixSampler;
}

/** Build a {@link MatrixSampler} from one draw. */
export function matrixSampler<M>(drawOne: (uniform: () => number) => M): MatrixSampler<M> {
  function sampleWith(rng: SampleWithRng): M;
  function sampleWith(rng: SampleWithRng, n: number): M[];
  function sampleWith(rng: SampleWithRng, n?: number): M | M[] {
    const uniform = _resolveUniformRng(rng);
    if (n === undefined) return drawOne(uniform);
    if (!Number.isSafeInteger(n) || n < 0) {
      throw new RangeError(`sampleWith: count must be a non-negative integer (got ${n})`);
    }
    return Array.from({ length: n }, () => drawOne(uniform));
  }
  return sampleWith;
}

/** A symmetric positive definite matrix with its Cholesky factor. */
export interface PositiveDefinite {
  matrix: MatrixRows;
  /** Lower triangular `L` with `L L' = matrix`. */
  factor: MatrixRows;
  logDet: f64;
  size: number;
}

/** Factor `m`, or return `null` when it is not symmetric and positive definite. */
export function factorPositiveDefinite(m: MatrixRows): PositiveDefinite | null {
  const size = m.length;
  const symmetric = m.every((row, i) =>
    row.every((v, j) => Math.abs(v - m[j][i]) <= 1e-10 * Math.sqrt(Math.abs(m[i][i] * m[j][j])))
  );
  const factor = symmetric ? choleskyFactor(m) : null;
  if (factor === null) return null;
  return {
    matrix: m,
    factor,
    logDet: 2 * factor.reduce((s, row, i) => s + Math.log(row[i]), 0),
    size,
  };
}

/** Read a finite matrix with at least one entry. */
export function readMatrix(fn: string, name: string, value: unknown): MatrixRows {
  const m = validateSpatialMatrix(value, fn, name);
  if (m.some((row) => row.some((v) => !Number.isFinite(v)))) {
    throw new RangeError(`${fn}: ${name} must hold finite numbers`);
  }
  return m;
}

/** Read a symmetric positive definite matrix, or throw. */
export function readPositiveDefinite(fn: string, name: string, value: unknown): PositiveDefinite {
  const m = readMatrix(fn, name, value);
  if (m.length !== m[0].length) throw notSquareError(`${fn}: ${name} must be square`);
  const factored = factorPositiveDefinite(m);
  if (factored === null) {
    throw new RangeError(`${fn}: ${name} must be symmetric and positive definite`);
  }
  return factored;
}

/** `L^-1 B` for a lower triangular `L`. */
export const solveLowerRows = (l: MatrixRows, b: readonly (readonly number[])[]): MatrixRows =>
  transposedMatrix(transposedMatrix(b).map((column) => solveLowerTriangular(l, column)));

/** Rows and columns exchanged. */
export const transposedMatrix = (a: readonly (readonly number[])[]): MatrixRows =>
  a[0].map((_, j) => a.map((row) => row[j]));

export const multiply = (
  a: readonly (readonly number[])[],
  b: readonly (readonly number[])[]
): MatrixRows => a.map((row) => b[0].map((_, j) => row.reduce((s, v, k) => s + v * b[k][j], 0)));

export const scaleMatrix = (a: readonly (readonly number[])[], c: number): MatrixRows =>
  a.map((row) => row.map((v) => c * v));

/** Sum of the squares of all entries. */
export const squaredNorm = (a: readonly (readonly number[])[]): f64 =>
  a.reduce((s, row) => s + row.reduce((t, v) => t + v * v, 0), 0);
