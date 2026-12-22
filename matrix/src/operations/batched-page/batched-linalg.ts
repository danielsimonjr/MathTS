/**
 * NumPy-Style Batched Linear Algebra Operations (#1703)
 *
 * Operates on stacked N-D arrays, `DenseMatrix`, or `Tensor` objects with trailing
 * matrix/vector dimensions (`(..., m, n)` / `(..., 3)`), matching NumPy 2.x broadcasting
 * conventions while leaving `compat` mathjs factories untouched:
 * - {@link detBatched} — batched determinant `(..., n, n) -> (...)`
 * - {@link invBatched} — batched matrix inverse `(..., n, n) -> (..., n, n)`
 * - {@link solveBatched} — batched linear solver with NumPy broadcasting
 * - {@link choleskyBatched} — batched Cholesky factorization (supports `upper: true`)
 * - {@link eigBatched} — batched eigendecomposition
 * - {@link svdBatched} — batched singular value decomposition
 * - {@link crossBatched} — batched 2-D and 3-D cross product with `axis` & broadcasting
 * - {@link matmulBatched} — batched matrix multiplication with NumPy broadcasting
 *
 * @packageDocumentation
 */

import { notSquareError } from '@danielsimonjr/mathts-core/internal';
import { DenseMatrix } from '../../types/DenseMatrix.js';
import { cholesky, type CholeskyModeOption } from '../triangular/cholesky.js';
import { lu, luSolve } from '../triangular/lu.js';
import {
  pageeig,
  pageinv,
  pagesvd,
  type PageEigOptions,
  type PageEigResult,
  type PageSvdOptions,
  type PageSvdResult,
} from './page-ops.js';
import {
  broadcastBatch,
  extractPage2D,
  flatToNested,
  permutePageFlat,
  readNdReal,
  pageRowMajorStrides,
  pageShapeSize,
  wrapNdReal,
  writePage2D,
  type PageArrayInput,
  type TensorBoxLike,
} from './tensor-bridge.js';

/** Options for {@link crossBatched}. */
export interface CrossBatchedOptions {
  /** Axis holding vector components of length 2 or 3 (default `-1`). */
  axis?: number;
  /** Axis for first operand `a` (overrides `axis`). */
  axisa?: number;
  /** Axis for second operand `b` (overrides `axis`). */
  axisb?: number;
  /** Axis for the output cross product (overrides `axis`, ignored when both inputs have length 2). */
  axisc?: number;
}

/** Determinant of a single `n × n` matrix via partial-pivoted elimination (returns `0` on singular). */
function detPage(mat: number[][]): number {
  const n = mat.length;
  if (n === 0) return 1;
  if (n === 1) return mat[0][0];
  if (n === 2) return mat[0][0] * mat[1][1] - mat[0][1] * mat[1][0];
  const W = mat.map((r) => r.slice());
  let sign = 1;
  for (let k = 0; k < n; k++) {
    let pivRow = k;
    let pivVal = Math.abs(W[k][k]);
    for (let i = k + 1; i < n; i++) {
      const v = Math.abs(W[i][k]);
      if (v > pivVal) {
        pivVal = v;
        pivRow = i;
      }
    }
    if (pivVal === 0) return 0;
    if (pivRow !== k) {
      const tmp = W[k];
      W[k] = W[pivRow];
      W[pivRow] = tmp;
      sign = -sign;
    }
    const piv = W[k][k];
    for (let i = k + 1; i < n; i++) {
      const f = W[i][k] / piv;
      for (let j = k + 1; j < n; j++) W[i][j] -= f * W[k][j];
    }
  }
  let prod = sign;
  for (let i = 0; i < n; i++) prod *= W[i][i];
  return prod;
}

/**
 * Batched determinant (`numpy.linalg.det` on stacked `(..., n, n)` arrays).
 *
 * Returns a scalar `number` for a 2-D `(n, n)` input, or an array / `Tensor` of shape `(...)`
 * for an N-D stack `(..., n, n)`.
 */
export function detBatched(A: PageArrayInput): unknown {
  const buf = readNdReal('detBatched', A);
  const rank = buf.shape.length;
  if (rank < 2) {
    throw new RangeError(
      `detBatched: input must be at least 2-D (got shape [${buf.shape.join(', ')}])`
    );
  }
  const m = buf.shape[rank - 2];
  const n = buf.shape[rank - 1];
  if (m !== n) {
    throw notSquareError(`detBatched: last two axes must be square (got ${m}×${n})`);
  }
  const batchShape = buf.shape.slice(0, rank - 2);
  const pages = pageShapeSize(batchShape);
  const out = new Float64Array(pages);
  for (let p = 0; p < pages; p++) {
    out[p] = detPage(extractPage2D(buf.data, p, n, n));
  }
  if (buf.kind === 'tensor') {
    return wrapNdReal(batchShape, out, 'tensor');
  }
  return flatToNested(batchShape, out);
}

/**
 * Batched matrix inverse (`numpy.linalg.inv` on stacked `(..., n, n)` arrays).
 */
export function invBatched<T extends TensorBoxLike>(A: T): T;
export function invBatched(A: DenseMatrix): DenseMatrix;
export function invBatched(A: PageArrayInput): unknown;
export function invBatched(A: PageArrayInput): unknown {
  return pageinv(A, { pageOrder: 'last' });
}

/**
 * Batched linear system solver (`numpy.linalg.solve` on stacked arrays).
 *
 * Supports:
 * - `A` of shape `(..., n, n)` and vector RHS `b` of shape `(..., n)` -> solution `(..., n)`
 *   (including 1-D `b` of shape `(n,)` broadcast across all batches of `A`, NumPy 2.x rule!).
 * - `A` of shape `(..., n, n)` and matrix RHS `b` of shape `(..., n, k)` -> solution `(..., n, k)`.
 */
export function solveBatched<T extends TensorBoxLike>(A: T, b: PageArrayInput): T;
export function solveBatched(A: PageArrayInput, b: PageArrayInput): unknown;
export function solveBatched(A: PageArrayInput, b: PageArrayInput): unknown {
  const bufA = readNdReal('solveBatched', A);
  const bufB = readNdReal('solveBatched', b);
  const rA = bufA.shape.length;
  const rB = bufB.shape.length;
  if (rA < 2) {
    throw new RangeError(`solveBatched: A must be at least 2-D (got rank ${rA})`);
  }
  const m = bufA.shape[rA - 2];
  const n = bufA.shape[rA - 1];
  if (m !== n) {
    throw notSquareError(`solveBatched: A must be square on its last two axes (got ${m}×${n})`);
  }
  if (rB < 1) {
    throw new RangeError('solveBatched: b must be at least 1-D');
  }

  // NumPy 2.x convention: b is a 1-D vector of length n, OR has same rank as A (matrix RHS (..., n, k)),
  // OR has rank rA - 1 with trailing dimension n (stacked vector RHS (..., n)).
  const isVectorRhs = rB === 1 || (rB === rA - 1 && bufB.shape[rB - 1] === n);
  const batchA = bufA.shape.slice(0, rA - 2);
  let batchB: number[];
  let k: number;
  if (isVectorRhs) {
    if (bufB.shape[rB - 1] !== n) {
      throw new RangeError(
        `solveBatched: vector b trailing length (${bufB.shape[rB - 1]}) must equal ${n}`
      );
    }
    batchB = bufB.shape.slice(0, rB - 1);
    k = 1;
  } else {
    if (rB < 2 || bufB.shape[rB - 2] !== n) {
      throw new RangeError(
        `solveBatched: matrix b row count (${bufB.shape[rB - 2]}) must equal ${n}`
      );
    }
    batchB = bufB.shape.slice(0, rB - 2);
    k = bufB.shape[rB - 1];
  }

  const { batchShape, stridesA, stridesB } = broadcastBatch('solveBatched', batchA, batchB);
  const pages = pageShapeSize(batchShape);
  const outStrides = pageRowMajorStrides(batchShape);
  const out = new Float64Array(pages * n * k);

  for (let p = 0; p < pages; p++) {
    let rem = p;
    let idxA = 0;
    let idxB = 0;
    for (let d = 0; d < batchShape.length; d++) {
      const c = Math.floor(rem / outStrides[d]);
      rem %= outStrides[d];
      idxA += c * stridesA[d];
      idxB += c * stridesB[d];
    }
    const matA = extractPage2D(bufA.data, idxA, n, n);
    const fac = lu(matA);
    const bBase = idxB * n * k;
    const rhs = new Float64Array(n);
    for (let col = 0; col < k; col++) {
      for (let i = 0; i < n; i++) rhs[i] = bufB.data[bBase + i * k + col];
      const sol = luSolve(fac, rhs);
      const outBase = p * n * k;
      for (let i = 0; i < n; i++) out[outBase + i * k + col] = sol[i];
    }
  }

  const outShape = isVectorRhs ? [...batchShape, n] : [...batchShape, n, k];
  const outKind = bufA.kind === 'tensor' || bufB.kind === 'tensor' ? 'tensor' : 'array';
  return wrapNdReal(outShape, out, outKind);
}

/**
 * Batched Cholesky decomposition (`numpy.linalg.cholesky` on stacked `(..., n, n)` SPD arrays).
 *
 * Supports `{ upper: true }` / `'upper'` (NumPy 2.x `upper=True`) and `{ lower: true }` / `'lower'` (default).
 */
export function choleskyBatched<T extends TensorBoxLike>(A: T, options?: CholeskyModeOption): T;
export function choleskyBatched(A: DenseMatrix, options?: CholeskyModeOption): DenseMatrix;
export function choleskyBatched(A: PageArrayInput, options?: CholeskyModeOption): unknown;
export function choleskyBatched(A: PageArrayInput, options?: CholeskyModeOption): unknown {
  const buf = readNdReal('choleskyBatched', A);
  const rank = buf.shape.length;
  if (rank < 2) {
    throw new RangeError(
      `choleskyBatched: input must be at least 2-D (got shape [${buf.shape.join(', ')}])`
    );
  }
  const m = buf.shape[rank - 2];
  const n = buf.shape[rank - 1];
  if (m !== n) {
    throw notSquareError(`choleskyBatched: last two axes must be square (got ${m}×${n})`);
  }
  const batchShape = buf.shape.slice(0, rank - 2);
  const pages = pageShapeSize(batchShape);
  const out = new Float64Array(pages * n * n);

  for (let p = 0; p < pages; p++) {
    const mat = extractPage2D(buf.data, p, n, n);
    const res = cholesky(mat, options);
    const fac = 'U' in res ? res.U.toArray() : res.L.toArray();
    writePage2D(out, p, fac, n, n);
  }
  return wrapNdReal(buf.shape, out, buf.kind);
}

/**
 * Batched eigendecomposition (`numpy.linalg.eig` on stacked `(..., n, n)` arrays).
 */
export function eigBatched(A: PageArrayInput, options: PageEigOptions = {}): PageEigResult {
  return pageeig(A, { ...options, pageOrder: 'last' });
}

/**
 * Batched singular value decomposition (`numpy.linalg.svd` on stacked `(..., m, n)` arrays).
 */
export function svdBatched(
  A: PageArrayInput,
  options: PageSvdOptions & ({ computeUv: false } | { compute_uv: false })
): unknown;
export function svdBatched(
  A: PageArrayInput,
  options?: PageSvdOptions | 'econ' | 'full'
): PageSvdResult;
export function svdBatched(
  A: PageArrayInput,
  options?: PageSvdOptions | 'econ' | 'full'
): PageSvdResult | unknown {
  if (typeof options === 'string') {
    return pagesvd(A, options);
  }
  return pagesvd(A, { ...options, pageOrder: 'last' });
}

/** Move `axis` to the last dimension of a flat N-D buffer. */
function moveAxisToLast(
  fnName: string,
  shape: readonly number[],
  data: Float64Array,
  axis: number
): { shape: number[]; data: Float64Array; axis: number } {
  const rank = shape.length;
  const norm = axis < 0 ? axis + rank : axis;
  if (!Number.isInteger(norm) || norm < 0 || norm >= rank) {
    throw new RangeError(`${fnName}: axis ${axis} out of bounds for rank ${rank}`);
  }
  if (norm === rank - 1) return { shape: [...shape], data, axis: norm };
  const perm: number[] = [];
  for (let i = 0; i < rank; i++) if (i !== norm) perm.push(i);
  perm.push(norm);
  const moved = permutePageFlat(shape, data, perm);
  return { shape: moved.shape, data: moved.data, axis: norm };
}

/** Move the last axis back to position `targetAxis`. */
function moveLastToAxis(
  shape: readonly number[],
  data: Float64Array,
  targetAxis: number
): { shape: number[]; data: Float64Array } {
  const rank = shape.length;
  const norm = targetAxis < 0 ? targetAxis + rank : targetAxis;
  if (norm === rank - 1) return { shape: [...shape], data };
  const perm: number[] = [];
  for (let i = 0; i < norm; i++) perm.push(i);
  perm.push(rank - 1);
  for (let i = norm; i < rank - 1; i++) perm.push(i);
  return permutePageFlat(shape, data, perm);
}

/**
 * Batched cross product (`numpy.cross(a, b, axis=-1)`): supports both 2-D and 3-D vectors,
 * arbitrary `axis` / `axisa` / `axisb` / `axisc`, and NumPy batch broadcasting!
 *
 * - Two 3-vectors: returns 3-vector `[a1*b2 - a2*b1, a2*b0 - a0*b2, a0*b1 - a1*b0]`.
 * - Two 2-vectors: returns scalar z-component `a0*b1 - a1*b0` (dropping the vector axis, exact NumPy rule!).
 * - Mixed 2-vector and 3-vector: pads the 2-vector with `0` in z and returns a 3-vector!
 */
export function crossBatched(
  a: PageArrayInput,
  b: PageArrayInput,
  options: CrossBatchedOptions = {}
): unknown {
  const bufA = readNdReal('crossBatched', a);
  const bufB = readNdReal('crossBatched', b);
  if (bufA.shape.length < 1 || bufB.shape.length < 1) {
    throw new RangeError('crossBatched: operands must have rank >= 1');
  }
  const axA = options.axisa ?? options.axis ?? -1;
  const axB = options.axisb ?? options.axis ?? -1;
  const movA = moveAxisToLast('crossBatched', bufA.shape, bufA.data, axA);
  const movB = moveAxisToLast('crossBatched', bufB.shape, bufB.data, axB);

  const dimA = movA.shape[movA.shape.length - 1];
  const dimB = movB.shape[movB.shape.length - 1];
  if ((dimA !== 2 && dimA !== 3) || (dimB !== 2 && dimB !== 3)) {
    throw new RangeError(
      `crossBatched: incompatible vector lengths for cross product (${dimA} and ${dimB}; expected 2 or 3)`
    );
  }

  const batchA = movA.shape.slice(0, -1);
  const batchB = movB.shape.slice(0, -1);
  const { batchShape, stridesA, stridesB } = broadcastBatch('crossBatched', batchA, batchB);
  const count = pageShapeSize(batchShape);
  const outStrides = pageRowMajorStrides(batchShape);
  const scalarOut = dimA === 2 && dimB === 2;
  const outDim = scalarOut ? 1 : 3;
  const out = new Float64Array(count * outDim);

  for (let p = 0; p < count; p++) {
    let rem = p;
    let idxA = 0;
    let idxB = 0;
    for (let d = 0; d < batchShape.length; d++) {
      const c = Math.floor(rem / outStrides[d]);
      rem %= outStrides[d];
      idxA += c * stridesA[d];
      idxB += c * stridesB[d];
    }
    const baseA = idxA * dimA;
    const baseB = idxB * dimB;
    const a0 = movA.data[baseA];
    const a1 = movA.data[baseA + 1];
    const a2 = dimA === 3 ? movA.data[baseA + 2] : 0;
    const b0 = movB.data[baseB];
    const b1 = movB.data[baseB + 1];
    const b2 = dimB === 3 ? movB.data[baseB + 2] : 0;

    if (scalarOut) {
      out[p] = a0 * b1 - a1 * b0;
    } else {
      const oBase = p * 3;
      out[oBase] = a1 * b2 - a2 * b1;
      out[oBase + 1] = a2 * b0 - a0 * b2;
      out[oBase + 2] = a0 * b1 - a1 * b0;
    }
  }

  const outKind = bufA.kind === 'tensor' || bufB.kind === 'tensor' ? 'tensor' : 'array';
  if (scalarOut) {
    return outKind === 'tensor'
      ? wrapNdReal(batchShape, out, 'tensor')
      : flatToNested(batchShape, out);
  }
  const outShapeLast = [...batchShape, 3];
  const axC = options.axisc ?? options.axis ?? -1;
  const restored = moveLastToAxis(outShapeLast, out, axC);
  return wrapNdReal(restored.shape, restored.data, outKind);
}

/**
 * Batched matrix multiplication (`numpy.matmul` / `numpy.linalg.matmul` on N-D arrays).
 *
 * Follows exact NumPy `@` / `matmul` semantics:
 * - 1-D `@` 1-D -> scalar dot product
 * - 1-D `@` 2-D+ -> prepend `1` to `a`, multiply, drop prepended axis
 * - 2-D+ `@` 1-D -> append `1` to `b`, multiply, drop appended axis
 * - N-D `@` M-D -> broadcast batch axes `(..., m, k) @ (..., k, n) -> (..., m, n)`!
 */
export function matmulBatched<T extends TensorBoxLike>(a: T, b: PageArrayInput): T;
export function matmulBatched(a: PageArrayInput, b: PageArrayInput): unknown;
export function matmulBatched(a: PageArrayInput, b: PageArrayInput): unknown {
  const bufA = readNdReal('matmulBatched', a);
  const bufB = readNdReal('matmulBatched', b);
  const rA = bufA.shape.length;
  const rB = bufB.shape.length;
  if (rA < 1 || rB < 1) {
    throw new RangeError('matmulBatched: operands must have rank >= 1 (scalars are not allowed)');
  }

  const padA = rA === 1;
  const padB = rB === 1;
  const shapeA = padA ? [1, bufA.shape[0]] : bufA.shape;
  const shapeB = padB ? [bufB.shape[0], 1] : bufB.shape;
  const m = shapeA[shapeA.length - 2];
  const k = shapeA[shapeA.length - 1];
  const k2 = shapeB[shapeB.length - 2];
  const n = shapeB[shapeB.length - 1];
  if (k !== k2) {
    throw new RangeError(`matmulBatched: inner dimensions do not match (${k} vs ${k2})`);
  }

  const batchA = shapeA.slice(0, -2);
  const batchB = shapeB.slice(0, -2);
  const { batchShape, stridesA, stridesB } = broadcastBatch('matmulBatched', batchA, batchB);
  const pages = pageShapeSize(batchShape);
  const outStrides = pageRowMajorStrides(batchShape);
  const out = new Float64Array(pages * m * n);

  for (let p = 0; p < pages; p++) {
    let rem = p;
    let idxA = 0;
    let idxB = 0;
    for (let d = 0; d < batchShape.length; d++) {
      const c = Math.floor(rem / outStrides[d]);
      rem %= outStrides[d];
      idxA += c * stridesA[d];
      idxB += c * stridesB[d];
    }
    const baseA = idxA * m * k;
    const baseB = idxB * k * n;
    const baseO = p * m * n;
    for (let i = 0; i < m; i++) {
      const aRow = baseA + i * k;
      const oRow = baseO + i * n;
      for (let t = 0; t < k; t++) {
        const ait = bufA.data[aRow + t];
        if (ait === 0) continue;
        const bRow = baseB + t * n;
        for (let j = 0; j < n; j++) {
          out[oRow + j] += ait * bufB.data[bRow + j];
        }
      }
    }
  }

  const outShape: number[] = [...batchShape];
  if (!padA) outShape.push(m);
  if (!padB) outShape.push(n);
  const outKind = bufA.kind === 'tensor' || bufB.kind === 'tensor' ? 'tensor' : 'array';
  if (outShape.length === 0) return out[0];
  return wrapNdReal(outShape, out, outKind);
}
