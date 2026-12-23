/**
 * Block-diagonal Schur decomposition and modal realizations.
 *
 * @packageDocumentation
 */

import {
  assertSquareMat,
  cAbs,
  ctrlCSub,
  eyeMat,
  frobeniusNorm,
  mulMat,
  scaleMat,
  toFiniteMatrix,
  transposeMat,
} from '../linalg-helpers.js';
import type { LtiModelInput, StateSpaceModel } from '../models.js';
import type { ComplexPoint, ControlMatrixInput } from '../types.js';
import {
  matrixEigvalsOfQuasiTriangular,
  orderedRealSchur,
  quasiTriangularBlocks,
  sliceMat,
  solveQuasiTriangularSylvester,
} from '../system-kernels/equations.js';
import { rebuildStateSpace, toStateSpaceModel } from '../system-kernels/model-access.js';
import { ordschur } from '@danielsimonjr/mathts-matrix';

/** Result of {@link bdschur}. */
export interface BlockSchurResult {
  /** Transformation with `A = T B T^-1`. */
  T: number[][];
  /** Inverse of `T`. */
  Ti: number[][];
  /** Block-diagonal matrix of quasi-upper-triangular Schur blocks. */
  B: number[][];
  /** Orders of the diagonal blocks. */
  blks: number[];
}

/** Options of {@link modalreal}. */
export interface ModalRealizationOptions {
  /** Upper bound on the condition of the block-diagonalizing transformation (default `1e8`). */
  condmax?: number;
}

/** Result of {@link modalreal}. */
export interface ModalRealizationResult {
  /** Modal realization with block-diagonal `A`. */
  sys: StateSpaceModel;
  /** Orders of the modal blocks. */
  blks: number[];
  /** Left transformation: `A_modal = TL A TR`, `B_modal = TL B`. */
  TL: number[][];
  /** Right transformation: `C_modal = C TR`; `TL TR = I`. */
  TR: number[][];
}

function checkCondMax(condmax: number, name: string): number {
  if (typeof condmax !== 'number' || !(condmax >= 1)) {
    throw new RangeError(`${name}: condmax must be a number >= 1, got ${String(condmax)}`);
  }
  return condmax;
}

/** Block-diagonalize a validated real matrix; see {@link bdschur}. */
export function blockDiagonalSchur(
  A: readonly (readonly number[])[],
  condmax: number,
  name: string
): BlockSchurResult {
  const n = A.length;
  const start = orderedRealSchur(A, () => true);
  let T = start.T;
  let V = start.U;
  let Vi = transposeMat(V);
  const blks: number[] = [];
  let left = 0;
  const bound = Math.sqrt(condmax);
  while (left < n) {
    const rest = n - left;
    let W = sliceMat(T, left, n, left, n);
    let Z = eyeMat(rest);
    let size: number = quasiTriangularBlocks(W)[0].size;
    let X: number[][] = [];
    while (size < rest) {
      const F = sliceMat(W, 0, size, 0, size);
      const G = sliceMat(W, size, rest, size, rest);
      let ok = true;
      try {
        X = solveQuasiTriangularSylvester(
          F,
          G,
          scaleMat(sliceMat(W, 0, size, size, rest), -1),
          name
        );
        ok = frobeniusNorm(X) <= bound && X.every((r) => r.every((v) => Number.isFinite(v)));
      } catch {
        ok = false;
      }
      if (ok) break;
      // Join the remaining block whose eigenvalue is nearest to the current block.
      const evs = matrixEigvalsOfQuasiTriangular(W);
      let next = size;
      let dist = Number.POSITIVE_INFINITY;
      for (let j = size; j < rest; j++) {
        for (let i = 0; i < size; i++) {
          const d = cAbs(ctrlCSub(evs[j], evs[i]));
          if (d < dist) {
            dist = d;
            next = j;
          }
        }
      }
      const blocks = quasiTriangularBlocks(W);
      const chosen = blocks.find((b) => next >= b.start && next < b.start + b.size);
      const priority = evs.map((_, i) =>
        i < size
          ? 2
          : chosen !== undefined && i >= chosen.start && i < chosen.start + chosen.size
            ? 1
            : 0
      );
      const moved = ordschur(Z, W, priority);
      Z = moved.U;
      W = moved.T;
      size += chosen?.size ?? 1;
    }
    if (size >= rest) X = [];
    // Apply the reordering Z to the trailing columns, then the decoupling [I X; 0 I].
    const Zf = eyeMat(n);
    for (let i = 0; i < rest; i++) for (let j = 0; j < rest; j++) Zf[left + i][left + j] = Z[i][j];
    V = mulMat(V, Zf);
    Vi = mulMat(transposeMat(Zf), Vi);
    if (X.length > 0) {
      const S = eyeMat(n);
      const Si = eyeMat(n);
      for (let i = 0; i < size; i++) {
        for (let j = 0; j < rest - size; j++) {
          S[left + i][left + size + j] = X[i][j];
          Si[left + i][left + size + j] = -X[i][j];
        }
      }
      V = mulMat(V, S);
      Vi = mulMat(Si, Vi);
    }
    T = blockKeep(T, W, left, size);
    blks.push(size);
    left += size;
  }
  return { T: V, Ti: Vi, B: T, blks };
}

/** Write `W` at `left`, with the coupling of the first `size` rows cleared. */
function blockKeep(T: number[][], W: number[][], left: number, size: number): number[][] {
  const out = T.map((r) => r.slice());
  for (let i = 0; i < W.length; i++) {
    for (let j = 0; j < W.length; j++) {
      out[left + i][left + j] = i < size && j >= size ? 0 : W[i][j];
    }
  }
  return out;
}

/**
 * Block-diagonal Schur decomposition `A = T B T^-1` (MATLAB `bdschur`).
 *
 * `B` is block diagonal with quasi-upper-triangular Schur blocks. A block is split
 * off only while the decoupling transformation stays bounded: `condmax` limits the
 * squared norm of each Sylvester solution, so nearly repeated eigenvalues share a
 * block. `T` is well conditioned relative to an eigenvector matrix.
 *
 * @param A - Real square matrix (`n x n`)
 * @param condmax - Bound on the condition of the transformation (default `1e4`)
 * @returns `{ T, Ti, B, blks }`
 *
 * @example
 * bdschur([[1, 1], [0, 2]]).blks; // => [1, 1]
 */
export function bdschur(A: ControlMatrixInput, condmax = 1e4): BlockSchurResult {
  const M = toFiniteMatrix(A, 'bdschur');
  assertSquareMat(M, 'bdschur');
  return blockDiagonalSchur(M, checkCondMax(condmax, 'bdschur'), 'bdschur');
}

/** Turn every simple 2x2 Schur block into the form `[sigma omega; -omega sigma]` and scale columns to unit norm. */
export function normalizeModalBasis(res: BlockSchurResult): BlockSchurResult {
  const n = res.T.length;
  const T = res.T.map((r) => r.slice());
  const Ti = res.Ti.map((r) => r.slice());
  const B = res.B.map((r) => r.slice());
  let at = 0;
  for (const size of res.blks) {
    if (size === 1) {
      let norm = 0;
      for (let i = 0; i < n; i++) norm = Math.hypot(norm, T[i][at]);
      for (let i = 0; i < n; i++) {
        T[i][at] /= norm;
        Ti[at][i] *= norm;
      }
    } else if (size === 2 && B[at + 1][at] !== 0) {
      const [a, b, c, d] = [B[at][at], B[at][at + 1], B[at + 1][at], B[at + 1][at + 1]];
      const ev: ComplexPoint = matrixEigvalsOfQuasiTriangular([
        [a, b],
        [c, d],
      ])[0];
      if (ev.im !== 0) {
        // Eigenvector v = (b, lambda - a) or (lambda - d, c); columns Re v and Im v.
        const v = Math.abs(b) >= Math.abs(c) ? [b, 0, ev.re - a, ev.im] : [ev.re - d, ev.im, c, 0];
        const W = [
          [v[0], v[1]],
          [v[2], v[3]],
        ];
        const cols = [0, 1].map((j) => T.map((r) => r[at] * W[0][j] + r[at + 1] * W[1][j]));
        const norm = Math.sqrt(cols.reduce((s, col) => s + col.reduce((q, x) => q + x * x, 0), 0));
        for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) T[i][at + j] = cols[j][i] / norm;
        const det = W[0][0] * W[1][1] - W[0][1] * W[1][0];
        for (let i = 0; i < n; i++) {
          const r0 = Ti[at][i];
          const r1 = Ti[at + 1][i];
          Ti[at][i] = ((W[1][1] * r0 - W[0][1] * r1) / det) * norm;
          Ti[at + 1][i] = ((-W[1][0] * r0 + W[0][0] * r1) / det) * norm;
        }
        B[at][at] = ev.re;
        B[at + 1][at + 1] = ev.re;
        B[at][at + 1] = ev.im;
        B[at + 1][at] = -ev.im;
      }
    }
    at += size;
  }
  return { T, Ti, B, blks: res.blks };
}

/**
 * Modal realization with block-diagonal `A` (MATLAB `modalreal`).
 *
 * Simple real modes give `1 x 1` blocks and simple complex pairs `sigma +/- j omega`
 * give `[sigma omega; -omega sigma]`. Nearly repeated modes share one Schur block
 * so that the transformation stays well conditioned.
 *
 * @param sys - LTI model or state-space record
 * @param options - `{ condmax }`
 * @returns `{ sys, blks, TL, TR }` with `A_modal = TL A TR`
 *
 * @example
 * modalreal(ss([[-1, 1], [0, -2]], [[1], [1]], [[1, 0]], [[0]])).blks; // => [1, 1]
 */
export function modalreal(
  sys: LtiModelInput,
  options: ModalRealizationOptions = {}
): ModalRealizationResult {
  const model = toStateSpaceModel(sys, 'modalreal');
  const condmax = checkCondMax(options.condmax ?? 1e8, 'modalreal');
  const res = normalizeModalBasis(blockDiagonalSchur(model.A, condmax, 'modalreal'));
  return {
    sys: rebuildStateSpace(
      {
        A: res.B,
        B: mulMat(res.Ti, model.B, model.inputs),
        C: mulMat(model.C, res.T, model.states),
        D: model.D,
      },
      model
    ),
    blks: res.blks,
    TL: res.Ti,
    TR: res.T,
  };
}
