/**
 * Schur & Generalized Schur (QZ) Reordering and Real/Complex Form Converters (#1703)
 *
 * Implements:
 * - {@link ordeig} — eigenvalues of a real Schur matrix `T` or QZ pencil `(AA, BB)` in diagonal order
 * - {@link rsf2csf} — real Schur form `(U, T)` to complex Schur form `(U, UIm, T, TIm)`
 * - {@link cdf2rdf} — complex diagonal form `(V, D)` to real block-diagonal form `(V, D)`
 * - {@link ordschur} — reorder real Schur form `A = U T Uᵀ` via Bai–Demmel block swaps
 * - {@link ordqz} — reorder generalized real Schur form `(AA, BB, Q, Z)` via Kågström–Poromaa swaps
 *
 * @packageDocumentation
 */

import { notSquareError } from '@danielsimonjr/mathts-core/internal';
import { decompositionInputToNestedArray } from '../as-packed.js';
import { realSchurToComplexRaw, schurInternal } from '../eigen/schur.js';
import type { LinalgMatrixInput } from './cholesky-ext.js';

/** Complex scalar `{ re, im }` returned by Schur/QZ eigenvalue routines. */
export interface SchurEigenvalue {
  /** Real part. */
  re: number;
  /** Imaginary part. */
  im: number;
}

/** Complex matrix represented as separate real and imaginary 2-D arrays. */
export interface ComplexMatrixParts {
  /** Real part `m × n`. */
  re: number[][];
  /** Imaginary part `m × n`. */
  im: number[][];
}

/** Result of {@link rsf2csf}: complex Schur factorization `A = (U + i UIm)(T + i TIm)(U + i UIm)ᴴ`. */
export interface Rsf2CsfResult {
  /** Real part of unitary matrix `U`. */
  U: number[][];
  /** Imaginary part of unitary matrix `U`. */
  UIm: number[][];
  /** Real part of upper-triangular complex Schur matrix `T`. */
  T: number[][];
  /** Imaginary part of upper-triangular complex Schur matrix `T`. */
  TIm: number[][];
}

/** Result of {@link cdf2rdf}: real block-diagonal form `(V, D)`. */
export interface Cdf2RdfResult {
  /** Real basis matrix `V`. */
  V: number[][];
  /** Real block-diagonal matrix `D` with 1×1 and 2×2 blocks. */
  D: number[][];
}

/** Result of {@link ordschur}: reordered real Schur factorization `U T Uᵀ`. */
export interface OrdSchurResult {
  /** Reordered orthogonal matrix `U`. */
  U: number[][];
  /** Reordered quasi-upper-triangular matrix `T`. */
  T: number[][];
}

/** Result of {@link ordqz}: reordered generalized Schur (QZ) factorization. */
export interface OrdQzResult {
  /** Reordered quasi-upper-triangular `AA`. */
  AA: number[][];
  /** Reordered upper-triangular `BB`. */
  BB: number[][];
  /** Reordered left orthogonal matrix `Q`. */
  Q: number[][];
  /** Reordered right orthogonal matrix `Z`. */
  Z: number[][];
}

/**
 * Selection specification for {@link ordschur} and {@link ordqz}:
 * - `'lhp'`: left half-plane (`Re(λ) < 0`)
 * - `'rhp'`: right half-plane (`Re(λ) > 0`)
 * - `'udi'`: inside unit disk (`|λ| < 1`)
 * - `'udo'`: outside unit disk (`|λ| > 1`)
 * - `boolean[]`: select positions where `true`
 * - `number[]`: cluster priority array (MATLAB convention: larger values move to top-left)
 * - `(lambda: SchurEigenvalue) => boolean`: custom predicate
 */
export type SchurSelect =
  | 'lhp'
  | 'rhp'
  | 'udi'
  | 'udo'
  | readonly boolean[]
  | readonly number[]
  | ((lambda: SchurEigenvalue) => boolean);

/** Check squareness and return mutable nested copy. */
function assertSquareMatrix(fnName: string, input: LinalgMatrixInput): number[][] {
  const rows = decompositionInputToNestedArray(input);
  const n = rows.length;
  for (let i = 0; i < n; i++) {
    if (rows[i].length !== n) {
      throw notSquareError(`${fnName}: matrix must be square (got ${n}×${rows[i].length})`);
    }
    for (let j = 0; j < n; j++) {
      if (!Number.isFinite(rows[i][j])) {
        throw new RangeError(`${fnName}: matrix contains non-finite entry at (${i}, ${j})`);
      }
    }
  }
  return rows.map((r) => r.slice());
}

/** Compute eigenvalues of a 2×2 real matrix `[[a, b], [c, d]]`. */
function eig2x2(a: number, b: number, c: number, d: number): [SchurEigenvalue, SchurEigenvalue] {
  const tr = (a + d) / 2;
  const diff = (a - d) / 2;
  const disc = diff * diff + b * c;
  if (disc < 0) {
    const im = Math.sqrt(-disc);
    return [
      { re: tr, im },
      { re: tr, im: -im },
    ];
  }
  const s = Math.sqrt(disc);
  return [
    { re: tr + s, im: 0 },
    { re: tr - s, im: 0 },
  ];
}

/** Compute generalized eigenvalues of a 2×2 real pencil `(A, B)` with upper-triangular `B`. */
function genEig2x2(
  a00: number,
  a01: number,
  a10: number,
  a11: number,
  b00: number,
  b01: number,
  b10: number,
  b11: number
): [SchurEigenvalue, SchurEigenvalue] {
  // det(A - λ B) = (b00 b11 - b01 b10) λ² - (a00 b11 + a11 b00 - a01 b10 - a10 b01) λ + (a00 a11 - a01 a10)
  const c2 = b00 * b11 - b01 * b10;
  const c1 = -(a00 * b11 + a11 * b00 - a01 * b10 - a10 * b01);
  const c0 = a00 * a11 - a01 * a10;
  if (Math.abs(c2) <= 1e-300) {
    const l1 = Math.abs(c1) > 1e-300 ? -c0 / c1 : Infinity;
    return [
      { re: l1, im: 0 },
      { re: Infinity, im: 0 },
    ];
  }
  const b = c1 / c2;
  const c = c0 / c2;
  const half = -b / 2;
  const disc = half * half - c;
  if (disc < 0) {
    const im = Math.sqrt(-disc);
    return [
      { re: half, im },
      { re: half, im: -im },
    ];
  }
  const s = Math.sqrt(disc);
  return [
    { re: half + s, im: 0 },
    { re: half - s, im: 0 },
  ];
}

/** Identify the block structure (sizes `1` or `2` and start indices) of a quasi-upper-triangular matrix `T`. */
function schurBlocks(T: readonly (readonly number[])[]): Array<{ start: number; size: 1 | 2 }> {
  const n = T.length;
  const blocks: Array<{ start: number; size: 1 | 2 }> = [];
  let i = 0;
  while (i < n) {
    if (i + 1 < n) {
      const sub = Math.abs(T[i + 1][i]);
      const scale = Math.abs(T[i][i]) + Math.abs(T[i + 1][i + 1]);
      if (sub > 1e-13 * Math.max(1, scale)) {
        blocks.push({ start: i, size: 2 });
        i += 2;
        continue;
      }
    }
    blocks.push({ start: i, size: 1 });
    i += 1;
  }
  return blocks;
}

/**
 * Extract eigenvalues from a quasi-upper-triangular real Schur matrix `T` (or generalized
 * real Schur pencil `(AA, BB)`) in their exact diagonal block order (MATLAB `ordeig`).
 *
 * @param T - Real quasi-upper-triangular Schur matrix `T` (or `AA` for a pencil).
 * @param BB - Optional upper-triangular `BB` for generalized eigenvalues of `(T, BB)`.
 * @returns Eigenvalues `{ re, im }[]` in diagonal order.
 */
export function ordeig(T: LinalgMatrixInput, BB?: LinalgMatrixInput): SchurEigenvalue[] {
  const A = assertSquareMatrix('ordeig', T);
  const n = A.length;
  if (n === 0) return [];
  const B = BB !== undefined ? assertSquareMatrix('ordeig', BB) : null;
  if (B !== null && B.length !== n) {
    throw new RangeError(`ordeig: BB dimension (${B.length}) must match AA (${n})`);
  }

  const blocks = schurBlocks(A);
  const values: SchurEigenvalue[] = [];
  for (const blk of blocks) {
    const i = blk.start;
    if (blk.size === 1) {
      if (B === null) {
        values.push({ re: A[i][i], im: 0 });
      } else {
        const bii = B[i][i];
        values.push({ re: bii === 0 ? (A[i][i] === 0 ? NaN : Infinity) : A[i][i] / bii, im: 0 });
      }
    } else {
      if (B === null) {
        const [e1, e2] = eig2x2(A[i][i], A[i][i + 1], A[i + 1][i], A[i + 1][i + 1]);
        values.push(e1, e2);
      } else {
        const [e1, e2] = genEig2x2(
          A[i][i],
          A[i][i + 1],
          A[i + 1][i],
          A[i + 1][i + 1],
          B[i][i],
          B[i][i + 1],
          B[i + 1][i],
          B[i + 1][i + 1]
        );
        values.push(e1, e2);
      }
    }
  }
  return values;
}

/**
 * Convert a real Schur decomposition `(U, T)` to complex Schur form `(U_c, T_c)`
 * where `T_c` is strictly upper-triangular with complex eigenvalues on the diagonal
 * and `U_c` is unitary (`U_c T_c U_cᴴ = U T Uᵀ`).
 *
 * Follows MATLAB `[Uc, Tc] = rsf2csf(U, T)` parameter order (orthogonal `U` first,
 * quasi-upper-triangular `T` second). When called with a single matrix `T`, uses `U = I`.
 *
 * @param U - Orthogonal matrix `U` (or `T` alone if second argument omitted).
 * @param T - Optional quasi-upper-triangular real Schur matrix `T`.
 * @returns `{ U, UIm, T, TIm }`.
 */
export function rsf2csf(U: LinalgMatrixInput, T?: LinalgMatrixInput): Rsf2CsfResult {
  let uMat: number[][];
  let tMat: number[][];
  if (T === undefined) {
    tMat = assertSquareMatrix('rsf2csf', U);
    const n = tMat.length;
    uMat = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))
    );
  } else {
    uMat = assertSquareMatrix('rsf2csf', U);
    tMat = assertSquareMatrix('rsf2csf', T);
    if (uMat.length !== tMat.length) {
      throw new RangeError(
        `rsf2csf: U (${uMat.length}×${uMat.length}) and T (${tMat.length}×${tMat.length}) must have the same size`
      );
    }
  }
  const { QRe, QIm, TRe, TIm } = realSchurToComplexRaw(uMat, tMat);
  return { U: QRe, UIm: QIm, T: TRe, TIm };
}

/**
 * Convert a complex diagonal eigenvalue/eigenvector form `(V, D)` to real block-diagonal
 * form `(V_r, D_r)` (MATLAB `[Vr, Dr] = cdf2rdf(V, D)` / SciPy `scipy.linalg.cdf2rdf`).
 *
 * Adjacent complex-conjugate eigenvalue pairs `(a + b i, a - b i)` with conjugate eigenvectors
 * `(v, conj(v))` are replaced by real 2×2 blocks `[[a, b], [-b, a]]` and real columns
 * `[Re(v), Im(v)]`, preserving `V_r D_r V_r⁻¹ = V D V⁻¹`.
 *
 * @param V - Complex eigenvector matrix `{ re, im }` (columns are eigenvectors) or real `number[][]`.
 * @param D - Complex diagonal matrix `{ re, im }` or array of eigenvalues `{ re, im }[]`.
 * @returns Real `{ V, D }` in block-diagonal form.
 */
export function cdf2rdf(
  V: ComplexMatrixParts | LinalgMatrixInput,
  D: ComplexMatrixParts | readonly SchurEigenvalue[] | LinalgMatrixInput
): Cdf2RdfResult {
  let vRe: number[][];
  let vIm: number[][];
  if (typeof V === 'object' && V !== null && 're' in V && 'im' in V) {
    vRe = V.re.map((r) => r.slice());
    vIm = V.im.map((r) => r.slice());
  } else {
    vRe = assertSquareMatrix('cdf2rdf', V);
    vIm = vRe.map((r) => new Array<number>(r.length).fill(0));
  }
  const n = vRe.length;
  for (let i = 0; i < n; i++) {
    if (vRe[i].length !== n || vIm[i].length !== n) {
      throw notSquareError('cdf2rdf: V must be square');
    }
  }

  const diagRe = new Array<number>(n).fill(0);
  const diagIm = new Array<number>(n).fill(0);
  const isEigArray = (x: unknown): x is readonly SchurEigenvalue[] =>
    Array.isArray(x) &&
    (x.length === 0 || (typeof x[0] === 'object' && x[0] !== null && 're' in x[0]));
  if (isEigArray(D)) {
    if (D.length !== n) {
      throw new RangeError(`cdf2rdf: eigenvalue array length (${D.length}) must match V (${n})`);
    }
    for (let i = 0; i < n; i++) {
      diagRe[i] = D[i].re;
      diagIm[i] = D[i].im;
    }
  } else if (typeof D === 'object' && D !== null && 're' in D && 'im' in D) {
    const dc = D as ComplexMatrixParts;
    if (dc.re.length !== n || dc.im.length !== n) {
      throw new RangeError('cdf2rdf: D must match V dimensions');
    }
    for (let i = 0; i < n; i++) {
      diagRe[i] = dc.re[i][i];
      diagIm[i] = dc.im[i][i];
    }
  } else {
    const dr = assertSquareMatrix('cdf2rdf', D as LinalgMatrixInput);
    if (dr.length !== n) throw new RangeError('cdf2rdf: D must match V dimensions');
    for (let i = 0; i < n; i++) diagRe[i] = dr[i][i];
  }

  const Vr: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const Dr: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));

  let i = 0;
  while (i < n) {
    if (Math.abs(diagIm[i]) > 1e-14) {
      if (i + 1 >= n) {
        throw new RangeError('cdf2rdf: unmatched complex eigenvalue without conjugate partner');
      }
      const a = diagRe[i];
      const b = diagIm[i];
      if (
        Math.abs(diagRe[i + 1] - a) > 1e-8 * Math.max(1, Math.abs(a)) ||
        Math.abs(diagIm[i + 1] + b) > 1e-8 * Math.max(1, Math.abs(b))
      ) {
        throw new RangeError(
          'cdf2rdf: complex eigenvalues must appear in adjacent conjugate pairs'
        );
      }
      // Block [[a, b], [-b, a]]; columns [Re(v_i), Im(v_i)] satisfy:
      // A [Re(v), Im(v)] = [a Re(v) - b Im(v), b Re(v) + a Im(v)] = [Re(v), Im(v)] [[a, b], [-b, a]].
      Dr[i][i] = a;
      Dr[i][i + 1] = b;
      Dr[i + 1][i] = -b;
      Dr[i + 1][i + 1] = a;
      for (let r = 0; r < n; r++) {
        Vr[r][i] = vRe[r][i];
        Vr[r][i + 1] = vIm[r][i];
      }
      i += 2;
    } else {
      Dr[i][i] = diagRe[i];
      for (let r = 0; r < n; r++) Vr[r][i] = vRe[r][i];
      i += 1;
    }
  }

  return { V: Vr, D: Dr };
}

/** Solve small `d × d` linear system `A x = b` via Gaussian elimination with complete pivoting. */
function solveSmallLinear(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((r, i) => [...r, b[i]]);
  const colPerm = Array.from({ length: n }, (_, i) => i);

  for (let k = 0; k < n; k++) {
    let bestR = k;
    let bestC = k;
    let bestV = Math.abs(M[k][k]);
    for (let r = k; r < n; r++) {
      for (let c = k; c < n; c++) {
        const v = Math.abs(M[r][c]);
        if (v > bestV) {
          bestV = v;
          bestR = r;
          bestC = c;
        }
      }
    }
    if (bestV === 0) continue;
    if (bestR !== k) {
      const tmp = M[k];
      M[k] = M[bestR];
      M[bestR] = tmp;
    }
    if (bestC !== k) {
      for (let r = 0; r < n; r++) {
        const tmp = M[r][k];
        M[r][k] = M[r][bestC];
        M[r][bestC] = tmp;
      }
      const tp = colPerm[k];
      colPerm[k] = colPerm[bestC];
      colPerm[bestC] = tp;
    }
    const piv = M[k][k];
    for (let r = k + 1; r < n; r++) {
      const f = M[r][k] / piv;
      M[r][k] = 0;
      for (let c = k + 1; c <= n; c++) M[r][c] -= f * M[k][c];
    }
  }

  const y = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = M[r][n];
    for (let c = r + 1; c < n; c++) s -= M[r][c] * y[c];
    y[r] = Math.abs(M[r][r]) > 1e-300 ? s / M[r][r] : 0;
  }

  const x = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) x[colPerm[i]] = y[i];
  return x;
}

/** Full Householder QR of a tiny `d × k` (`d <= 4, k <= 2`) matrix returning orthogonal `Q` (`d × d`). */
function tinyFullQrQ(Y: number[][]): number[][] {
  const d = Y.length;
  const k = Y[0].length;
  const R = Y.map((r) => r.slice());
  const Q = Array.from({ length: d }, (_, i) =>
    Array.from({ length: d }, (_, j) => (i === j ? 1 : 0))
  );

  for (let j = 0; j < k; j++) {
    let nrm2 = 0;
    for (let i = j; i < d; i++) nrm2 += R[i][j] * R[i][j];
    const nrm = Math.sqrt(nrm2);
    if (nrm === 0) continue;
    const alpha = R[j][j] >= 0 ? -nrm : nrm;
    const v = new Array<number>(d - j);
    v[0] = R[j][j] - alpha;
    for (let i = j + 1; i < d; i++) v[i - j] = R[i][j];
    let vv = 0;
    for (let i = 0; i < v.length; i++) vv += v[i] * v[i];
    if (vv === 0) continue;
    const beta = 2 / vv;

    // Left multiply R[j..d-1, j..k-1]
    for (let c = j; c < k; c++) {
      let dot = 0;
      for (let i = 0; i < v.length; i++) dot += v[i] * R[j + i][c];
      for (let i = 0; i < v.length; i++) R[j + i][c] -= beta * v[i] * dot;
    }
    // Right multiply Q[0..d-1, j..d-1]
    for (let r = 0; r < d; r++) {
      let dot = 0;
      for (let i = 0; i < v.length; i++) dot += Q[r][j + i] * v[i];
      for (let i = 0; i < v.length; i++) Q[r][j + i] -= beta * dot * v[i];
    }
  }
  return Q;
}

/** Multiply `A * B` for small dense matrices. */
function smallMul(A: number[][], B: number[][]): number[][] {
  const m = A.length;
  const k = B.length;
  const n = B[0].length;
  const out = Array.from({ length: m }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < m; i++) {
    for (let p = 0; p < k; p++) {
      const aip = A[i][p];
      if (aip === 0) continue;
      for (let j = 0; j < n; j++) out[i][j] += aip * B[p][j];
    }
  }
  return out;
}

/** Transpose a small matrix. */
function smallT(A: number[][]): number[][] {
  const m = A.length;
  const n = A[0].length;
  return Array.from({ length: n }, (_, j) => Array.from({ length: m }, (_, i) => A[i][j]));
}

/**
 * Swap two adjacent real Schur blocks starting at `pos` with sizes `n1` and `n2` (`n1, n2 ∈ {1, 2}`)
 * in place on `(U, T)`, preserving `U T Uᵀ` and quasi-upper-triangular form.
 */
function swapSchurBlocks(U: number[][], T: number[][], pos: number, n1: 1 | 2, n2: 1 | 2): void {
  const n = T.length;
  const d = n1 + n2;

  // Solve Sylvester equation T11 * X - X * T22 = -T12 for X (n1 × n2)
  const dim = n1 * n2;
  const sys = Array.from({ length: dim }, () => new Array<number>(dim).fill(0));
  const rhs = new Array<number>(dim).fill(0);
  const idx = (r: number, c: number): number => r * n2 + c;

  for (let r = 0; r < n1; r++) {
    for (let c = 0; c < n2; c++) {
      const row = idx(r, c);
      rhs[row] = -T[pos + r][pos + n1 + c];
      for (let k = 0; k < n1; k++) {
        sys[row][idx(k, c)] += T[pos + r][pos + k];
      }
      for (let k = 0; k < n2; k++) {
        sys[row][idx(r, k)] -= T[pos + n1 + k][pos + n1 + c];
      }
    }
  }

  const xFlat = solveSmallLinear(sys, rhs);
  // Build d × n2 invariant subspace basis Y = [X; I_{n2}]
  const Y = Array.from({ length: d }, (_, r) => {
    const row = new Array<number>(n2).fill(0);
    if (r < n1) {
      for (let c = 0; c < n2; c++) row[c] = xFlat[idx(r, c)];
    } else {
      row[r - n1] = 1;
    }
    return row;
  });

  // Orthogonal Qloc from full QR of Y: Qloc^T * M * Qloc puts T22's spectrum at top-left!
  let Qloc = tinyFullQrQ(Y);
  const M = Array.from({ length: d }, (_, r) =>
    Array.from({ length: d }, (_, c) => T[pos + r][pos + c])
  );
  let Mnew = smallMul(smallMul(smallT(Qloc), M), Qloc);

  // Standardize any 2×2 diagonal block whose eigenvalues became real (so T stays canonical real Schur)
  const standardizeBlock = (offset: number, sz: number): void => {
    if (sz !== 2) return;
    const b00 = Mnew[offset][offset];
    const b01 = Mnew[offset][offset + 1];
    const b10 = Mnew[offset + 1][offset];
    const b11 = Mnew[offset + 1][offset + 1];
    const diff = (b00 - b11) / 2;
    if (diff * diff + b01 * b10 >= 0) {
      const sub = schurInternal(
        [
          [b00, b01],
          [b10, b11],
        ],
        100,
        1e-14
      );
      const G: number[][] = Array.from({ length: d }, (_, i) =>
        Array.from({ length: d }, (_, j) => (i === j ? 1 : 0))
      );
      G[offset][offset] = sub.Q[0][0];
      G[offset][offset + 1] = sub.Q[0][1];
      G[offset + 1][offset] = sub.Q[1][0];
      G[offset + 1][offset + 1] = sub.Q[1][1];
      Qloc = smallMul(Qloc, G);
      Mnew = smallMul(smallMul(smallT(G), Mnew), G);
    }
  };
  standardizeBlock(0, n2);
  standardizeBlock(n2, n1);

  const Qt = smallT(Qloc);
  // Apply Qloc^T to rows pos..pos+d-1 of T (cols pos..n-1)
  const tRows = Array.from({ length: d }, (_, r) => T[pos + r].slice(pos));
  for (let r = 0; r < d; r++) {
    for (let c = 0; c < n - pos; c++) {
      let s = 0;
      for (let k = 0; k < d; k++) s += Qt[r][k] * tRows[k][c];
      T[pos + r][pos + c] = s;
    }
  }
  // Apply Qloc to cols pos..pos+d-1 of T (rows 0..pos+d-1)
  for (let r = 0; r < pos + d; r++) {
    const slice = T[r].slice(pos, pos + d);
    for (let c = 0; c < d; c++) {
      let s = 0;
      for (let k = 0; k < d; k++) s += slice[k] * Qloc[k][c];
      T[r][pos + c] = s;
    }
  }
  // Zero below-block entries inside the swapped window
  for (let r = n2; r < d; r++) {
    for (let c = 0; c < n2; c++) T[pos + r][pos + c] = 0;
  }
  // Apply Qloc to cols pos..pos+d-1 of U (all rows 0..n-1)
  for (let r = 0; r < n; r++) {
    const slice = U[r].slice(pos, pos + d);
    for (let c = 0; c < d; c++) {
      let s = 0;
      for (let k = 0; k < d; k++) s += slice[k] * Qloc[k][c];
      U[r][pos + c] = s;
    }
  }
}

/** Resolve selection priority score per Schur block (higher priority moves toward top-left). */
function blockPriorities(
  fnName: string,
  blocks: ReadonlyArray<{ start: number; size: 1 | 2 }>,
  evals: readonly SchurEigenvalue[],
  select: SchurSelect
): number[] {
  const n = evals.length;
  if (typeof select === 'string') {
    let pred: (ev: SchurEigenvalue) => boolean;
    switch (select) {
      case 'lhp':
        pred = (ev) => ev.re < 0;
        break;
      case 'rhp':
        pred = (ev) => ev.re > 0;
        break;
      case 'udi':
        pred = (ev) => Math.hypot(ev.re, ev.im) < 1;
        break;
      case 'udo':
        pred = (ev) => Math.hypot(ev.re, ev.im) > 1;
        break;
      default:
        throw new TypeError(
          `${fnName}: unknown selection keyword "${String(select)}" (expected 'lhp', 'rhp', 'udi', or 'udo')`
        );
    }
    return blocks.map((blk) => (pred(evals[blk.start]) ? 1 : 0));
  }
  if (typeof select === 'function') {
    return blocks.map((blk) => (select(evals[blk.start]) ? 1 : 0));
  }
  if (Array.isArray(select)) {
    if (select.length !== n) {
      throw new RangeError(
        `${fnName}: select length (${select.length}) must match matrix order (${n})`
      );
    }
    return blocks.map((blk) => {
      const v = select[blk.start];
      return typeof v === 'boolean' ? (v ? 1 : 0) : Number(v);
    });
  }
  throw new TypeError(`${fnName}: select must be a keyword, array, or predicate function`);
}

/**
 * Reorder a real Schur decomposition `A = U · T · Uᵀ` so that selected eigenvalues appear
 * in the top-left corner of `T` (MATLAB `ordschur`).
 *
 * Uses exact orthogonal Bai–Demmel adjacent block swaps for all 1×1 and 2×2 block pairs.
 * Preserves `U_new T_new U_newᵀ = U T Uᵀ` and `U_newᵀ U_new = I` to machine precision.
 *
 * @param U - Orthogonal matrix from real Schur decomposition.
 * @param T - Quasi-upper-triangular real Schur matrix.
 * @param select - `'lhp' | 'rhp' | 'udi' | 'udo'`, boolean/cluster array, or predicate `(λ) => boolean`.
 * @returns Reordered `{ U, T }`.
 */
export function ordschur(
  U: LinalgMatrixInput,
  T: LinalgMatrixInput,
  select: SchurSelect
): OrdSchurResult {
  const uMat = assertSquareMatrix('ordschur', U);
  const tMat = assertSquareMatrix('ordschur', T);
  const n = tMat.length;
  if (uMat.length !== n) {
    throw new RangeError(`ordschur: U (${uMat.length}) and T (${n}) must have the same size`);
  }
  if (n <= 1) return { U: uMat, T: tMat };

  const blocks = schurBlocks(tMat);
  const evals = ordeig(tMat);
  const prios = blockPriorities('ordschur', blocks, evals, select);

  // Stable insertion-sort bubble of blocks by descending priority!
  const bList = blocks.map((b, i) => ({ size: b.size, prio: prios[i] }));
  for (let i = 1; i < bList.length; i++) {
    let j = i;
    while (j > 0 && bList[j].prio > bList[j - 1].prio) {
      let pos = 0;
      for (let k = 0; k < j - 1; k++) pos += bList[k].size;
      swapSchurBlocks(uMat, tMat, pos, bList[j - 1].size, bList[j].size);
      const tmp = bList[j - 1];
      bList[j - 1] = bList[j];
      bList[j] = tmp;
      j--;
    }
  }

  return { U: uMat, T: tMat };
}

/**
 * Swap two adjacent generalized real Schur (QZ) blocks of sizes `n1` and `n2` at `pos`
 * in place on `(AA, BB, Q, Z)`, preserving `Q AA Zᵀ` and `Q BB Zᵀ` with `BB` upper-triangular.
 */
function swapQzBlocks(
  AA: number[][],
  BB: number[][],
  Q: number[][],
  Z: number[][],
  pos: number,
  n1: 1 | 2,
  n2: 1 | 2
): void {
  const n = AA.length;
  const d = n1 + n2;

  // Solve coupled generalized Sylvester system (2 * n1 * n2 unknowns: R and L, each n1 × n2):
  //   AA11 * R - L * AA22 = -AA12
  //   BB11 * R - L * BB22 = -BB12
  const half = n1 * n2;
  const dim = 2 * half;
  const sys = Array.from({ length: dim }, () => new Array<number>(dim).fill(0));
  const rhs = new Array<number>(dim).fill(0);
  const rIdx = (r: number, c: number): number => r * n2 + c;
  const lIdx = (r: number, c: number): number => half + r * n2 + c;

  for (let r = 0; r < n1; r++) {
    for (let c = 0; c < n2; c++) {
      const rowA = rIdx(r, c);
      const rowB = lIdx(r, c);
      rhs[rowA] = -AA[pos + r][pos + n1 + c];
      rhs[rowB] = -BB[pos + r][pos + n1 + c];
      for (let k = 0; k < n1; k++) {
        sys[rowA][rIdx(k, c)] += AA[pos + r][pos + k];
        sys[rowB][rIdx(k, c)] += BB[pos + r][pos + k];
      }
      for (let k = 0; k < n2; k++) {
        sys[rowA][lIdx(r, k)] -= AA[pos + n1 + k][pos + n1 + c];
        sys[rowB][lIdx(r, k)] -= BB[pos + n1 + k][pos + n1 + c];
      }
    }
  }

  const sol = solveSmallLinear(sys, rhs);
  const YRight = Array.from({ length: d }, (_, r) => {
    const row = new Array<number>(n2).fill(0);
    if (r < n1) {
      for (let c = 0; c < n2; c++) row[c] = sol[rIdx(r, c)];
    } else {
      row[r - n1] = 1;
    }
    return row;
  });
  const YLeft = Array.from({ length: d }, (_, r) => {
    const row = new Array<number>(n2).fill(0);
    if (r < n1) {
      for (let c = 0; c < n2; c++) row[c] = sol[lIdx(r, c)];
    } else {
      row[r - n1] = 1;
    }
    return row;
  });

  let Qloc = tinyFullQrQ(YLeft);
  const Zloc = tinyFullQrQ(YRight);

  // Compute local transformed BB block and restore strictly upper-triangular 2×2 blocks via Givens on Qloc
  const Bwin = Array.from({ length: d }, (_, r) =>
    Array.from({ length: d }, (_, c) => BB[pos + r][pos + c])
  );
  let Bnew = smallMul(smallMul(smallT(Qloc), Bwin), Zloc);

  const upperTriangularize2x2 = (offset: number, sz: number): void => {
    if (sz !== 2) return;
    const b00 = Bnew[offset][offset];
    const b10 = Bnew[offset + 1][offset];
    if (Math.abs(b10) <= 1e-15 * Math.max(1, Math.abs(b00))) return;
    const hyp = Math.hypot(b00, b10);
    const c = b00 / hyp;
    const s = b10 / hyp;
    // Left multiply Bnew by G = [[c, s], [-s, c]] -> right multiply Qloc by G^T = [[c, -s], [s, c]]
    const G: number[][] = Array.from({ length: d }, (_, i) =>
      Array.from({ length: d }, (_, j) => (i === j ? 1 : 0))
    );
    G[offset][offset] = c;
    G[offset][offset + 1] = -s;
    G[offset + 1][offset] = s;
    G[offset + 1][offset + 1] = c;
    Qloc = smallMul(Qloc, G);
    Bnew = smallMul(smallT(G), Bnew);
  };
  upperTriangularize2x2(0, n2);
  upperTriangularize2x2(n2, n1);

  const Qt = smallT(Qloc);
  const applyLeftRight = (M: number[][]): void => {
    const rowsCopy = Array.from({ length: d }, (_, r) => M[pos + r].slice(pos));
    for (let r = 0; r < d; r++) {
      for (let c = 0; c < n - pos; c++) {
        let s = 0;
        for (let k = 0; k < d; k++) s += Qt[r][k] * rowsCopy[k][c];
        M[pos + r][pos + c] = s;
      }
    }
    for (let r = 0; r < pos + d; r++) {
      const slice = M[r].slice(pos, pos + d);
      for (let c = 0; c < d; c++) {
        let s = 0;
        for (let k = 0; k < d; k++) s += slice[k] * Zloc[k][c];
        M[r][pos + c] = s;
      }
    }
  };

  applyLeftRight(AA);
  applyLeftRight(BB);

  // Zero strictly below-block entries in AA and strictly lower entries in BB
  for (let r = n2; r < d; r++) {
    for (let c = 0; c < n2; c++) {
      AA[pos + r][pos + c] = 0;
      BB[pos + r][pos + c] = 0;
    }
  }
  for (let r = 0; r < d; r++) {
    for (let c = 0; c < r; c++) BB[pos + r][pos + c] = 0;
  }

  // Update Q = Q * Qloc and Z = Z * Zloc
  const applyRightOrth = (U: number[][], O: number[][]): void => {
    for (let r = 0; r < n; r++) {
      const slice = U[r].slice(pos, pos + d);
      for (let c = 0; c < d; c++) {
        let s = 0;
        for (let k = 0; k < d; k++) s += slice[k] * O[k][c];
        U[r][pos + c] = s;
      }
    }
  };
  applyRightOrth(Q, Qloc);
  applyRightOrth(Z, Zloc);
}

/**
 * Reorder a generalized real Schur (QZ) decomposition `A = Q AA Zᵀ`, `B = Q BB Zᵀ`
 * so that selected generalized eigenvalues appear in the top-left corner of `(AA, BB)`
 * (MATLAB `ordqz(AA, BB, Q, Z, select)` / SciPy `scipy.linalg.ordqz`).
 *
 * @param AA - Quasi-upper-triangular generalized Schur factor `AA`.
 * @param BB - Upper-triangular generalized Schur factor `BB`.
 * @param Q - Left orthogonal matrix `Q`.
 * @param Z - Right orthogonal matrix `Z`.
 * @param select - `'lhp' | 'rhp' | 'udi' | 'udo'`, boolean/cluster array, or predicate `(λ) => boolean`.
 * @returns Reordered `{ AA, BB, Q, Z }`.
 */
export function ordqz(
  AA: LinalgMatrixInput,
  BB: LinalgMatrixInput,
  Q: LinalgMatrixInput,
  Z: LinalgMatrixInput,
  select: SchurSelect
): OrdQzResult {
  const aa = assertSquareMatrix('ordqz', AA);
  const bb = assertSquareMatrix('ordqz', BB);
  const q = assertSquareMatrix('ordqz', Q);
  const z = assertSquareMatrix('ordqz', Z);
  const n = aa.length;
  if (bb.length !== n || q.length !== n || z.length !== n) {
    throw new RangeError('ordqz: AA, BB, Q, and Z must all have the same square dimensions');
  }
  if (n <= 1) return { AA: aa, BB: bb, Q: q, Z: z };

  const blocks = schurBlocks(aa);
  const evals = ordeig(aa, bb);
  const prios = blockPriorities('ordqz', blocks, evals, select);

  const bList = blocks.map((b, i) => ({ size: b.size, prio: prios[i] }));
  for (let i = 1; i < bList.length; i++) {
    let j = i;
    while (j > 0 && bList[j].prio > bList[j - 1].prio) {
      let pos = 0;
      for (let k = 0; k < j - 1; k++) pos += bList[k].size;
      swapQzBlocks(aa, bb, q, z, pos, bList[j - 1].size, bList[j].size);
      const tmp = bList[j - 1];
      bList[j - 1] = bList[j];
      bList[j] = tmp;
      j--;
    }
  }

  return { AA: aa, BB: bb, Q: q, Z: z };
}
