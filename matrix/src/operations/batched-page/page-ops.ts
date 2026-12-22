/**
 * MATLAB-Style Page-Wise Linear Algebra Operations (#1703)
 *
 * Operates page-by-page across 2-D slices of N-D arrays, `DenseMatrix`, or `Tensor`
 * objects (default batch-first `(..., m, n)` matching NumPy & `Tensor.matmul`, with
 * optional `pageOrder: 'first'` for MATLAB `(m, n, ...)` layouts):
 * - {@link pagetranspose} — page-wise non-conjugate transpose
 * - {@link pagectranspose} — page-wise conjugate (Hermitian) transpose
 * - {@link pageinv} — page-wise matrix inverse
 * - {@link pagemldivide} — page-wise left division `A \ B` (with batch broadcasting)
 * - {@link pagemrdivide} — page-wise right division `A / B` (with batch broadcasting)
 * - {@link pagenorm} — page-wise matrix norm (`'fro'`, `'nuc'`, `1`, `2`, `Infinity`, etc.)
 * - {@link pageeig} — page-wise eigendecomposition
 * - {@link pagesvd} — page-wise singular value decomposition
 *
 * @packageDocumentation
 */

import { notSquareError } from '@danielsimonjr/mathts-core/internal';
import { DenseMatrix } from '../../types/DenseMatrix.js';
import { eig, type EigOptions } from '../eigen/eig.js';
import { lstsq } from '../svd/lstsq.js';
import { svd, singularValues, type SVDOptions } from '../svd/svd.js';
import { lu, luSolve } from '../triangular/lu.js';
import { matrixNorm, type MatrixNormOptions } from '../decompositions-1703/matrix-utils.js';
import {
  broadcastBatch,
  extractPage2D,
  flatToNested,
  normalizeToLastPage,
  readNdComplex,
  readNdReal,
  restoreFromLastPage,
  pageRowMajorStrides,
  pageShapeSize,
  wrapNdComplex,
  wrapNdReal,
  writePage2D,
  type PageArrayInput,
  type PageAxisOrder,
  type PageOrderOptions,
  type TensorBoxLike,
} from './tensor-bridge.js';

/** Options for {@link pagenorm}. */
export interface PageNormOptions extends PageOrderOptions {
  /** Norm order: `2` (default, matching MATLAB `pagenorm`), `'fro'`, `'nuc'`, `1`, `-1`, `-2`, `Infinity`, `-Infinity`. */
  p?: MatrixNormOptions['ord'];
}

/** Options for {@link pageeig}. */
export interface PageEigOptions extends PageOrderOptions, EigOptions {}

/** Result of {@link pageeig}. */
export interface PageEigResult {
  /** Eigenvalues `{ re, im }` organized by batch shape `(..., n)`. */
  values: unknown;
  /** Right eigenvectors real parts organized by `(..., n, n)` (when `computeVectors !== false`). */
  vectors?: unknown;
  /** Right eigenvectors imaginary parts organized by `(..., n, n)` (when `computeVectors !== false`). */
  vectorsIm?: unknown;
}

/** Options for {@link pagesvd}. */
export interface PageSvdOptions extends PageOrderOptions, SVDOptions {}

/** Result of {@link pagesvd}. */
export interface PageSvdResult {
  /** Left singular vectors `(..., m, k)` or `(..., m, m)`. */
  U: unknown;
  /** Singular values `(..., k)`. */
  S: unknown;
  /** Right singular vectors `(..., n, k)` or `(..., n, n)`. */
  V: unknown;
}

function getPageOrder(opts?: PageOrderOptions): PageAxisOrder {
  const order = opts?.pageOrder ?? 'last';
  if (order !== 'last' && order !== 'first') {
    throw new TypeError(`pageOrder must be 'last' or 'first' (got "${String(order)}")`);
  }
  return order;
}

/** Invert a single square `n × n` page via LU decomposition. */
function invertPage(mat: number[][]): number[][] {
  const n = mat.length;
  if (n === 0) return [];
  const fac = lu(mat);
  const inv: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const e = new Float64Array(n);
  for (let col = 0; col < n; col++) {
    e[col] = 1;
    const sol = luSolve(fac, e);
    e[col] = 0;
    for (let row = 0; row < n; row++) inv[row][col] = sol[row];
  }
  return inv;
}

/**
 * Page-wise non-conjugate transpose (MATLAB `pagetranspose`): swaps the two matrix
 * dimensions of every 2-D page in an N-D array, `DenseMatrix`, or `Tensor`.
 */
export function pagetranspose<T extends TensorBoxLike>(X: T, opts?: PageOrderOptions): T;
export function pagetranspose(X: DenseMatrix, opts?: PageOrderOptions): DenseMatrix;
export function pagetranspose(X: PageArrayInput, opts?: PageOrderOptions): unknown;
export function pagetranspose(X: PageArrayInput, opts?: PageOrderOptions): unknown {
  const pageOrder = getPageOrder(opts);
  const buf = readNdComplex('pagetranspose', X);
  if (buf.shape.length < 2) {
    throw new RangeError(
      `pagetranspose: input must have rank >= 2 (got shape [${buf.shape.join(', ')}])`
    );
  }
  const reNorm = normalizeToLastPage(buf.shape, buf.re, pageOrder);
  const imNorm = buf.isComplex
    ? normalizeToLastPage(buf.shape, buf.im, pageOrder)
    : { shape: reNorm.shape, data: buf.im };

  const rank = reNorm.shape.length;
  const m = reNorm.shape[rank - 2];
  const n = reNorm.shape[rank - 1];
  const batchShape = reNorm.shape.slice(0, rank - 2);
  const pages = pageShapeSize(batchShape);
  const pageSize = m * n;

  const outRe = new Float64Array(pages * pageSize);
  const outIm = new Float64Array(pages * pageSize);
  for (let p = 0; p < pages; p++) {
    const base = p * pageSize;
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < n; j++) {
        outRe[base + j * m + i] = reNorm.data[base + i * n + j];
        if (buf.isComplex) outIm[base + j * m + i] = imNorm.data[base + i * n + j];
      }
    }
  }
  const outShapeLast = [...batchShape, n, m];
  const reRestored = restoreFromLastPage(outShapeLast, outRe, pageOrder, 2);
  const imRestored = buf.isComplex
    ? restoreFromLastPage(outShapeLast, outIm, pageOrder, 2)
    : { shape: reRestored.shape, data: outIm };
  return wrapNdComplex(reRestored.shape, reRestored.data, imRestored.data, buf.isComplex, buf.kind);
}

/**
 * Page-wise conjugate (Hermitian) transpose (MATLAB `pagectranspose`): swaps the two matrix
 * dimensions of every 2-D page and conjugates complex entries (identical to {@link pagetranspose}
 * for real inputs).
 */
export function pagectranspose<T extends TensorBoxLike>(X: T, opts?: PageOrderOptions): T;
export function pagectranspose(X: DenseMatrix, opts?: PageOrderOptions): DenseMatrix;
export function pagectranspose(X: PageArrayInput, opts?: PageOrderOptions): unknown;
export function pagectranspose(X: PageArrayInput, opts?: PageOrderOptions): unknown {
  const pageOrder = getPageOrder(opts);
  const buf = readNdComplex('pagectranspose', X);
  if (buf.shape.length < 2) {
    throw new RangeError(
      `pagectranspose: input must have rank >= 2 (got shape [${buf.shape.join(', ')}])`
    );
  }
  const reNorm = normalizeToLastPage(buf.shape, buf.re, pageOrder);
  const imNorm = buf.isComplex
    ? normalizeToLastPage(buf.shape, buf.im, pageOrder)
    : { shape: reNorm.shape, data: buf.im };

  const rank = reNorm.shape.length;
  const m = reNorm.shape[rank - 2];
  const n = reNorm.shape[rank - 1];
  const batchShape = reNorm.shape.slice(0, rank - 2);
  const pages = pageShapeSize(batchShape);
  const pageSize = m * n;

  const outRe = new Float64Array(pages * pageSize);
  const outIm = new Float64Array(pages * pageSize);
  for (let p = 0; p < pages; p++) {
    const base = p * pageSize;
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < n; j++) {
        outRe[base + j * m + i] = reNorm.data[base + i * n + j];
        if (buf.isComplex) {
          const v = imNorm.data[base + i * n + j];
          outIm[base + j * m + i] = v === 0 ? 0 : -v;
        }
      }
    }
  }
  const outShapeLast = [...batchShape, n, m];
  const reRestored = restoreFromLastPage(outShapeLast, outRe, pageOrder, 2);
  const imRestored = buf.isComplex
    ? restoreFromLastPage(outShapeLast, outIm, pageOrder, 2)
    : { shape: reRestored.shape, data: outIm };
  return wrapNdComplex(reRestored.shape, reRestored.data, imRestored.data, buf.isComplex, buf.kind);
}

/**
 * Page-wise matrix inverse (MATLAB `pageinv`): inverts every square `n × n` page in an
 * N-D array, `DenseMatrix`, or `Tensor`.
 */
export function pageinv<T extends TensorBoxLike>(X: T, opts?: PageOrderOptions): T;
export function pageinv(X: DenseMatrix, opts?: PageOrderOptions): DenseMatrix;
export function pageinv(X: PageArrayInput, opts?: PageOrderOptions): unknown;
export function pageinv(X: PageArrayInput, opts?: PageOrderOptions): unknown {
  const pageOrder = getPageOrder(opts);
  const buf = readNdReal('pageinv', X);
  if (buf.shape.length < 2) {
    throw new RangeError(
      `pageinv: input must have rank >= 2 (got shape [${buf.shape.join(', ')}])`
    );
  }
  const norm = normalizeToLastPage(buf.shape, buf.data, pageOrder);
  const rank = norm.shape.length;
  const m = norm.shape[rank - 2];
  const n = norm.shape[rank - 1];
  if (m !== n) {
    throw notSquareError(`pageinv: pages must be square (got ${m}×${n})`);
  }
  const batchShape = norm.shape.slice(0, rank - 2);
  const pages = pageShapeSize(batchShape);
  const out = new Float64Array(pages * n * n);

  for (let p = 0; p < pages; p++) {
    const mat = extractPage2D(norm.data, p, n, n);
    const inv = invertPage(mat);
    writePage2D(out, p, inv, n, n);
  }
  const restored = restoreFromLastPage(norm.shape, out, pageOrder, 2);
  return wrapNdReal(restored.shape, restored.data, buf.kind);
}

/** Solve one page `A X = B` (`A` is `m × n`, `B` is `m × k`): LU for square, lstsq for rectangular. */
function solveSinglePage(A: number[][], B: number[][]): number[][] {
  const m = A.length;
  const n = m > 0 ? A[0].length : 0;
  const k = B.length > 0 ? B[0].length : 0;
  if (m === n) {
    const fac = lu(A);
    const X: number[][] = Array.from({ length: n }, () => new Array<number>(k).fill(0));
    const rhs = new Float64Array(n);
    for (let col = 0; col < k; col++) {
      for (let i = 0; i < n; i++) rhs[i] = B[i][col];
      const sol = luSolve(fac, rhs);
      for (let i = 0; i < n; i++) X[i][col] = sol[i];
    }
    return X;
  }
  return lstsq(A, B);
}

/**
 * Page-wise matrix left division `A \ B` (MATLAB `pagemldivide`): solves `A_p · X_p = B_p`
 * for each broadcast page `p`. Supports square systems (via LU) and rectangular systems
 * (via minimum-norm least squares), plus NumPy/MATLAB batch broadcasting.
 */
export function pagemldivide<T extends TensorBoxLike>(
  A: T,
  B: PageArrayInput,
  opts?: PageOrderOptions
): T;
export function pagemldivide(
  A: PageArrayInput,
  B: PageArrayInput,
  opts?: PageOrderOptions
): unknown;
export function pagemldivide(
  A: PageArrayInput,
  B: PageArrayInput,
  opts?: PageOrderOptions
): unknown {
  const pageOrder = getPageOrder(opts);
  const bufA = readNdReal('pagemldivide', A);
  const bufB = readNdReal('pagemldivide', B);
  if (bufA.shape.length < 2 || bufB.shape.length < 2) {
    throw new RangeError('pagemldivide: both A and B must have rank >= 2');
  }
  const normA = normalizeToLastPage(bufA.shape, bufA.data, pageOrder);
  const normB = normalizeToLastPage(bufB.shape, bufB.data, pageOrder);
  const rA = normA.shape.length;
  const rB = normB.shape.length;
  const m = normA.shape[rA - 2];
  const n = normA.shape[rA - 1];
  const mB = normB.shape[rB - 2];
  const k = normB.shape[rB - 1];
  if (m !== mB) {
    throw new RangeError(`pagemldivide: page row mismatch (${m} vs ${mB})`);
  }

  const batchA = normA.shape.slice(0, rA - 2);
  const batchB = normB.shape.slice(0, rB - 2);
  const { batchShape, stridesA, stridesB } = broadcastBatch('pagemldivide', batchA, batchB);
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
    const matA = extractPage2D(normA.data, idxA, m, n);
    const matB = extractPage2D(normB.data, idxB, m, k);
    const sol = solveSinglePage(matA, matB);
    writePage2D(out, p, sol, n, k);
  }

  const outShapeLast = [...batchShape, n, k];
  const restored = restoreFromLastPage(outShapeLast, out, pageOrder, 2);
  const outKind = bufA.kind === 'tensor' || bufB.kind === 'tensor' ? 'tensor' : bufA.kind;
  return wrapNdReal(restored.shape, restored.data, outKind);
}

/**
 * Page-wise matrix right division `A / B` (MATLAB `pagemrdivide`): solves `X_p · B_p = A_p`
 * for each broadcast page `p`, computed via `(B_pᵀ \ A_pᵀ)ᵀ`.
 */
export function pagemrdivide<T extends TensorBoxLike>(
  A: T,
  B: PageArrayInput,
  opts?: PageOrderOptions
): T;
export function pagemrdivide(
  A: PageArrayInput,
  B: PageArrayInput,
  opts?: PageOrderOptions
): unknown;
export function pagemrdivide(
  A: PageArrayInput,
  B: PageArrayInput,
  opts?: PageOrderOptions
): unknown {
  const pageOrder = getPageOrder(opts);
  const bufA = readNdReal('pagemrdivide', A);
  const bufB = readNdReal('pagemrdivide', B);
  if (bufA.shape.length < 2 || bufB.shape.length < 2) {
    throw new RangeError('pagemrdivide: both A and B must have rank >= 2');
  }
  const normA = normalizeToLastPage(bufA.shape, bufA.data, pageOrder);
  const normB = normalizeToLastPage(bufB.shape, bufB.data, pageOrder);
  const rA = normA.shape.length;
  const rB = normB.shape.length;
  const m = normA.shape[rA - 2];
  const n = normA.shape[rA - 1];
  const k = normB.shape[rB - 2];
  const nB = normB.shape[rB - 1];
  if (n !== nB) {
    throw new RangeError(`pagemrdivide: page column mismatch (${n} vs ${nB})`);
  }

  const batchA = normA.shape.slice(0, rA - 2);
  const batchB = normB.shape.slice(0, rB - 2);
  const { batchShape, stridesA, stridesB } = broadcastBatch('pagemrdivide', batchA, batchB);
  const pages = pageShapeSize(batchShape);
  const outStrides = pageRowMajorStrides(batchShape);
  const out = new Float64Array(pages * m * k);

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
    const matA = extractPage2D(normA.data, idxA, m, n);
    const matB = extractPage2D(normB.data, idxB, k, n);
    // Transpose A (n × m) and B (n × k), solve Bᵀ Xᵀ = Aᵀ, transpose Xᵀ back to (m × k)
    const At = Array.from({ length: n }, (_, j) => Array.from({ length: m }, (_, i) => matA[i][j]));
    const Bt = Array.from({ length: n }, (_, j) => Array.from({ length: k }, (_, i) => matB[i][j]));
    const Xt = solveSinglePage(Bt, At); // k × m
    const X = Array.from({ length: m }, (_, i) => Array.from({ length: k }, (_, j) => Xt[j][i]));
    writePage2D(out, p, X, m, k);
  }

  const outShapeLast = [...batchShape, m, k];
  const restored = restoreFromLastPage(outShapeLast, out, pageOrder, 2);
  const outKind = bufA.kind === 'tensor' || bufB.kind === 'tensor' ? 'tensor' : bufA.kind;
  return wrapNdReal(restored.shape, restored.data, outKind);
}

/**
 * Page-wise matrix norm (MATLAB `pagenorm(X, p)`): computes the matrix norm of each 2-D
 * page of `X` (`p = 2` default matching MATLAB, or `'fro'`, `'nuc'`, `1`, `-1`, `-2`, `Infinity`, `-Infinity`).
 */
export function pagenorm(
  X: PageArrayInput,
  pOrOpts?: MatrixNormOptions['ord'] | PageNormOptions,
  opts?: PageOrderOptions
): unknown {
  let ord: MatrixNormOptions['ord'] = 2;
  let pageOrder: PageAxisOrder = 'last';
  if (typeof pOrOpts === 'object' && pOrOpts !== null) {
    ord = pOrOpts.p ?? 2;
    pageOrder = getPageOrder(pOrOpts);
  } else {
    if (pOrOpts !== undefined) ord = pOrOpts;
    pageOrder = getPageOrder(opts);
  }

  const buf = readNdReal('pagenorm', X);
  if (buf.shape.length < 2) {
    throw new RangeError(
      `pagenorm: input must have rank >= 2 (got shape [${buf.shape.join(', ')}])`
    );
  }
  const norm = normalizeToLastPage(buf.shape, buf.data, pageOrder);
  const rank = norm.shape.length;
  const m = norm.shape[rank - 2];
  const n = norm.shape[rank - 1];
  const batchShape = norm.shape.slice(0, rank - 2);
  const pages = pageShapeSize(batchShape);
  const out = new Float64Array(pages);

  for (let p = 0; p < pages; p++) {
    const mat = extractPage2D(norm.data, p, m, n);
    out[p] = matrixNorm(mat, { ord }) as number;
  }

  if (buf.kind === 'tensor') {
    return wrapNdReal(batchShape, out, 'tensor');
  }
  return flatToNested(batchShape, out);
}

/**
 * Page-wise eigendecomposition (MATLAB `pageeig`): computes eigenvalues and optionally
 * column eigenvectors for each square `n × n` page of `X`.
 */
export function pageeig(X: PageArrayInput, opts: PageEigOptions = {}): PageEigResult {
  const pageOrder = getPageOrder(opts);
  const computeVectors = opts.computeVectors ?? true;
  const vectorLayout = opts.vectorLayout ?? 'columns';
  const buf = readNdReal('pageeig', X);
  if (buf.shape.length < 2) {
    throw new RangeError(
      `pageeig: input must have rank >= 2 (got shape [${buf.shape.join(', ')}])`
    );
  }
  const norm = normalizeToLastPage(buf.shape, buf.data, pageOrder);
  const rank = norm.shape.length;
  const m = norm.shape[rank - 2];
  const n = norm.shape[rank - 1];
  if (m !== n) {
    throw notSquareError(`pageeig: pages must be square (got ${m}×${n})`);
  }
  const batchShape = norm.shape.slice(0, rank - 2);
  const pages = pageShapeSize(batchShape);

  const valsFlat: Array<{ re: number; im: number }> = new Array(pages * n);
  const vecReFlat = computeVectors ? new Float64Array(pages * n * n) : null;
  const vecImFlat = computeVectors ? new Float64Array(pages * n * n) : null;

  for (let p = 0; p < pages; p++) {
    const mat = extractPage2D(norm.data, p, n, n);
    const res = eig(mat, { ...opts, computeVectors, vectorLayout });
    for (let i = 0; i < n; i++) valsFlat[p * n + i] = res.values[i];
    if (computeVectors && vecReFlat !== null && vecImFlat !== null) {
      writePage2D(vecReFlat, p, res.vectors, n, n);
      writePage2D(vecImFlat, p, res.vectorsIm, n, n);
    }
  }

  const values = flatToNested([...batchShape, n], valsFlat);
  if (!computeVectors || vecReFlat === null || vecImFlat === null) {
    return { values };
  }
  const vecShapeLast = [...batchShape, n, n];
  const reRestored = restoreFromLastPage(vecShapeLast, vecReFlat, pageOrder, 2);
  const imRestored = restoreFromLastPage(vecShapeLast, vecImFlat, pageOrder, 2);
  return {
    values,
    vectors: wrapNdReal(reRestored.shape, reRestored.data, buf.kind),
    vectorsIm: wrapNdReal(imRestored.shape, imRestored.data, buf.kind),
  };
}

/**
 * Page-wise singular value decomposition (MATLAB `pagesvd`): computes SVD for every 2-D
 * page of `X` (`'econ'` / `fullMatrices: false` by default, or `fullMatrices: true`, or
 * `computeUv: false` to return only per-page singular values).
 */
export function pagesvd(
  X: PageArrayInput,
  opts: PageSvdOptions & ({ computeUv: false } | { compute_uv: false })
): unknown;
export function pagesvd(X: PageArrayInput, opts?: PageSvdOptions | 'econ' | 'full'): PageSvdResult;
export function pagesvd(
  X: PageArrayInput,
  opts?: PageSvdOptions | 'econ' | 'full'
): PageSvdResult | unknown {
  let resolved: PageSvdOptions;
  if (typeof opts === 'string') {
    if (opts === 'econ') resolved = { fullMatrices: false };
    else if (opts === 'full') resolved = { fullMatrices: true };
    else
      throw new TypeError(`pagesvd: unknown string option "${opts}" (expected 'econ' or 'full')`);
  } else {
    resolved = opts ?? {};
  }
  const pageOrder = getPageOrder(resolved);
  const fullMatrices = resolved.fullMatrices ?? resolved.full_matrices ?? false;
  const computeUv = resolved.computeUv ?? resolved.compute_uv ?? true;

  const buf = readNdReal('pagesvd', X);
  if (buf.shape.length < 2) {
    throw new RangeError(
      `pagesvd: input must have rank >= 2 (got shape [${buf.shape.join(', ')}])`
    );
  }
  const norm = normalizeToLastPage(buf.shape, buf.data, pageOrder);
  const rank = norm.shape.length;
  const m = norm.shape[rank - 2];
  const n = norm.shape[rank - 1];
  const k = Math.min(m, n);
  const batchShape = norm.shape.slice(0, rank - 2);
  const pages = pageShapeSize(batchShape);

  const sFlat = new Float64Array(pages * k);
  if (!computeUv) {
    for (let p = 0; p < pages; p++) {
      const sv = singularValues(extractPage2D(norm.data, p, m, n));
      for (let i = 0; i < k; i++) sFlat[p * k + i] = sv[i];
    }
    return wrapNdReal([...batchShape, k], sFlat, buf.kind);
  }

  const uCols = fullMatrices ? m : k;
  const vCols = fullMatrices ? n : k;
  const uFlat = new Float64Array(pages * m * uCols);
  const vFlat = new Float64Array(pages * n * vCols);

  for (let p = 0; p < pages; p++) {
    const res = svd(extractPage2D(norm.data, p, m, n), {
      ...resolved,
      fullMatrices,
      computeUv: true,
      compute_uv: true,
    });
    for (let i = 0; i < k; i++) sFlat[p * k + i] = res.S[i];
    writePage2D(uFlat, p, res.U, m, uCols);
    writePage2D(vFlat, p, res.V, n, vCols);
  }

  const uRestored = restoreFromLastPage([...batchShape, m, uCols], uFlat, pageOrder, 2);
  const vRestored = restoreFromLastPage([...batchShape, n, vCols], vFlat, pageOrder, 2);
  return {
    U: wrapNdReal(uRestored.shape, uRestored.data, buf.kind),
    S: wrapNdReal([...batchShape, k], sFlat, buf.kind),
    V: wrapNdReal(vRestored.shape, vRestored.data, buf.kind),
  };
}
