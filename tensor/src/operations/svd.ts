/**
 * tensorSvd — truncated SVD for rank-N tensors.
 *
 * Partitions the axes of `t` into "row" axes (joining with U) and "col" axes
 * (the remaining axes, joining with V), permutes + reshapes `t` into a 2-D
 * matrix, calls the existing DenseMatrix SVD primitive, optionally truncates
 * the singular-value spectrum, and reshapes U / S / V back into Tensors.
 *
 * Phase-2 note: `rowAxes` is positional-integer-only. The named-Index overload
 * (accepting `ReadonlyArray<Index>`) is reserved for the Phase-1-enabled
 * follow-up once `Index` is part of the Tensor surface.
 *
 * The `joiningIndexName` option is accepted for forward-compatibility with the
 * labelled-tensor extension but is unused in Phase 2 — the output Tensors carry
 * no `axisLabels`.
 */

import { Tensor } from '../Tensor.js';
import { svd, svdWasm } from '@danielsimonjr/mathts-matrix';
import type { SVDResult } from '@danielsimonjr/mathts-matrix';
import { reshapeByRowAxes } from './reshape-axes.js';

/** Configures the truncation (maximum dimension and cutoff) for `tensorSvd`. */
export interface TensorSvdOpts {
  /** If set, keep at most `maxdim` singular values. */
  maxdim?: number;
  /**
   * If set, drop singular values whose absolute value is strictly less than
   * `cutoff`. Default is 0 (no cutoff). The test is `s >= cutoff`.
   */
  cutoff?: number;
  /**
   * Accepted for forward-compatibility with the labelled-tensor extension
   * (Phase-2-extension follow-up). Currently unused — output Tensors carry
   * no `axisLabels` in Phase 2.
   */
  joiningIndexName?: string;
}

/** Contains the U, S, and V factors and the truncation data from `tensorSvd`. */
export interface TensorSvdResult {
  /** U factor reshaped to [...rowDims, k]. */
  U: Tensor;
  /** Singular values as a rank-1 Tensor of shape [k]. */
  S: Tensor;
  /** V factor reshaped to [k, ...colDims]. */
  V: Tensor;
  /** Number of singular values retained after truncation. */
  truncatedDim: number;
  /** Sum of squares of the dropped singular values (Frobenius-norm squared of the discarded part). */
  truncationError: number;
}

/** Holds the 2-D matrix and the row and column dimensions that the SVD routines use. */
interface SvdPrep {
  matrix: number[][];
  rowDims: number[];
  colDims: number[];
  numRows: number;
  numCols: number;
}

/** Validate axes, permute, and reshape to the 2-D matrix the SVD routine wants. */
function prepareSvdMatrix(t: Tensor, rowAxes: ReadonlyArray<number>): SvdPrep {
  const { matrix, rowDims, colDims, numRows, numCols } = reshapeByRowAxes(t, rowAxes, {
    badAxis: (ax, rank) =>
      `tensorSvd: rowAxes contains invalid axis ${ax} for tensor of rank ${rank}`,
    noColAxis: 'tensorSvd: rowAxes covers all axes — at least one axis must remain for V',
    noRowAxis: 'tensorSvd: rowAxes is empty — at least one axis must be assigned to U',
  });

  return { matrix, rowDims, colDims, numRows, numCols };
}

/** Truncate the SVD result and build the output Tensors. Shared by `tensorSvd` and `tensorSvdWasm`. */
function finishSvd(result: SVDResult, prep: SvdPrep, opts?: TensorSvdOpts): TensorSvdResult {
  const { rowDims, colDims, numRows, numCols } = prep;
  // result.U is (numRows × numRows), result.V is (numCols × numCols),
  // result.S is an array of min(numRows, numCols) values in descending order.
  const { U: fullU, S: allS, V: fullV } = result;

  // --- Truncation ---
  const cutoff = opts?.cutoff ?? 0;
  const maxdim = opts?.maxdim;

  // Keep singular values where s >= cutoff, then apply maxdim cap.
  let k = allS.filter((s) => s >= cutoff).length;
  if (maxdim !== undefined) {
    k = Math.min(k, maxdim);
  }
  // k is at most min(numRows, numCols)
  k = Math.min(k, allS.length);

  // Truncation error: sum of squares of dropped singular values.
  let truncationError = 0;
  for (let i = k; i < allS.length; i++) {
    truncationError += allS[i] * allS[i];
  }

  const truncatedDim = k;

  // --- Build output Tensors ---
  // U_trunc: numRows × k  →  reshape to [...rowDims, k]
  // V_trunc: numCols × k  →  reshape to [k, ...colDims]
  // S_trunc: rank-1, shape [k]

  // Extract the first k columns of U (each row of fullU has numRows entries; column i of U)
  const uData = new Float64Array(numRows * k);
  for (let i = 0; i < numRows; i++) {
    for (let j = 0; j < k; j++) {
      uData[i * k + j] = fullU[i][j];
    }
  }
  const uTensor = new Tensor([...rowDims, k], uData);

  // Extract the first k columns of V (each row of fullV has numCols entries)
  // We want V_trunc shaped [k, ...colDims] — so element [j, ...colIdx] = V[colFlatIdx][j].
  // In the raw fullV layout: V[i][j] = j-th left-singular-vector component for col index i.
  // V_trunc[j, flatColIdx] = fullV[flatColIdx][j], so we transpose: (numCols × k) -> (k × numCols).
  const vData = new Float64Array(k * numCols);
  for (let j = 0; j < k; j++) {
    for (let i = 0; i < numCols; i++) {
      vData[j * numCols + i] = fullV[i][j];
    }
  }
  const vTensor = new Tensor([k, ...colDims], vData);

  // S tensor: rank-1, length k
  const sData = new Float64Array(k);
  for (let j = 0; j < k; j++) {
    sData[j] = allS[j];
  }
  const sTensor = new Tensor([k], sData);

  return {
    U: uTensor,
    S: sTensor,
    V: vTensor,
    truncatedDim,
    truncationError,
  };
}

/**
 * Truncated tensor SVD using the pure-JS DenseMatrix SVD primitive (synchronous).
 *
 * Compute the (optionally truncated) SVD of tensor `t` by partitioning its
 * axes into "row" and "col" groups.
 *
 * @param t        - Input tensor of rank ≥ 2 (U and V each need at least one axis).
 * @param rowAxes  - Axis indices (integers) whose dimensions form the row
 *                   dimension of the effective 2-D matrix. The remaining axes
 *                   form the column dimension. The order of `rowAxes` controls
 *                   the layout of the U output tensor.
 * @param opts     - Optional truncation / naming settings.
 */
export function tensorSvd(
  t: Tensor,
  rowAxes: ReadonlyArray<number>,
  opts?: TensorSvdOpts
): TensorSvdResult {
  const prep = prepareSvdMatrix(t, rowAxes);
  return finishSvd(svd(prep.matrix, { tolerance: 1e-12 }), prep, opts);
}

/**
 * Async JS shim for truncated tensor SVD via `svdWasm`.
 *
 * The AssemblyScript WASM SVD kernel was retired and removed (measured slower
 * than JS); `svdWasm` is an async JS shim that delegates to the pure-JS `svd`
 * implementation (in thin/economy form). Kept `async` for API compatibility —
 * returns the same result as {@link tensorSvd}.
 */
export async function tensorSvdWasm(
  t: Tensor,
  rowAxes: ReadonlyArray<number>,
  opts?: TensorSvdOpts
): Promise<TensorSvdResult> {
  const prep = prepareSvdMatrix(t, rowAxes);
  return finishSvd(await svdWasm(prep.matrix, { tolerance: 1e-12 }), prep, opts);
}
