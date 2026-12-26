/**
 * LTI state-space, transfer-function, and zero-pole-gain conversions:
 * `abcdNormalize` (`abcd_normalize`), `ss2zpk`, `zpk2ss`, plus internal
 * representation conversion and discretization helpers.
 *
 * @packageDocumentation
 */

import type {
  ControlComplexInput,
  ControlMatrixInput,
  ControlVectorInput,
  DiscretizeMethod,
  NormalizedStateSpace,
  ZpkRecord,
} from './types.js';
import {
  addMat,
  blockDiagMat,
  charPolyFromMatrix,
  cloneMat,
  eyeMat,
  hcatMat,
  invertMatrix,
  matrixEigvals,
  matrixExp,
  mulMat,
  polyFromRootsReal,
  polyRootsReal,
  ctrlPolyScale,
  scaleMat,
  toComplexPoint,
  toFiniteVector,
  trimPoly,
  vcatMat,
  zerosMat,
} from './linalg-helpers.js';
import { nativeMatrixRows } from '../matrix-functions/acceleration/native-matrix-rows.js';
import { cont2discrete } from '@danielsimonjr/mathts-signal/internal';

/** Input accepted by {@link abcdNormalize}: scalar, 1D vector, 2D matrix, MathTS matrix, or null/undefined. */
export type AbcdMatrixInput = number | ControlVectorInput | ControlMatrixInput | null | undefined;

/** Convert a scalar, 1D vector, 2D array, or MathTS Matrix into a 2D finite numeric array (NumPy `atleast_2d` semantics). */
function atleast2D(
  input: AbcdMatrixInput,
  name: string,
  param: string
): { rows: number; cols: number; data: number[][] } {
  if (input === null || input === undefined) {
    return { rows: 0, cols: 0, data: [] };
  }
  if (typeof input === 'number') {
    if (!Number.isFinite(input)) {
      throw new RangeError(`${name}: parameter ${param} contains non-finite value ${input}`);
    }
    return { rows: 1, cols: 1, data: [[input]] };
  }
  if (input instanceof Float64Array) {
    if (input.length === 0) return { rows: 0, cols: 0, data: [] };
    const row = Array.from(input);
    for (let j = 0; j < row.length; j++) {
      if (!Number.isFinite(row[j])) {
        throw new RangeError(`${name}: parameter ${param} contains non-finite value`);
      }
    }
    return { rows: 1, cols: row.length, data: [row] };
  }
  if (Array.isArray(input)) {
    if (input.length === 0) return { rows: 0, cols: 0, data: [] };
    const first = input[0];
    if (typeof first === 'number') {
      const row = new Array<number>(input.length);
      for (let j = 0; j < input.length; j++) {
        const v = input[j];
        if (typeof v !== 'number') {
          throw new TypeError(`${name}: parameter ${param} must contain only numbers`);
        }
        if (!Number.isFinite(v)) {
          throw new RangeError(`${name}: parameter ${param} contains non-finite value`);
        }
        row[j] = v;
      }
      return { rows: 1, cols: row.length, data: [row] };
    }
    if (Array.isArray(first)) {
      const cols = first.length;
      if (cols === 0) return { rows: 0, cols: 0, data: [] };
      const data: number[][] = new Array(input.length);
      for (let i = 0; i < input.length; i++) {
        const srcRow = input[i];
        if (!Array.isArray(srcRow) || srcRow.length !== cols) {
          throw new RangeError(`${name}: parameter ${param} must be rectangular`);
        }
        const row = new Array<number>(cols);
        for (let j = 0; j < cols; j++) {
          const v = srcRow[j];
          if (typeof v !== 'number') {
            throw new TypeError(`${name}: parameter ${param} must contain only numbers`);
          }
          if (!Number.isFinite(v)) {
            throw new RangeError(`${name}: parameter ${param} contains non-finite value`);
          }
          row[j] = v;
        }
        data[i] = row;
      }
      return { rows: input.length, cols, data };
    }
    throw new TypeError(`${name}: parameter ${param} must be a 1D or 2D numeric array or Matrix`);
  }

  if (typeof input !== 'object') {
    throw new TypeError(`${name}: parameter ${param} must be a numeric array, scalar, or Matrix`);
  }

  // Fallback for MathTS DenseMatrix / SparseMatrix inputs via nativeMatrixRows.
  let mat: unknown;
  try {
    mat = nativeMatrixRows(input);
  } catch {
    throw new TypeError(`${name}: parameter ${param} must be a numeric array, scalar, or Matrix`);
  }
  if (!Array.isArray(mat)) {
    throw new TypeError(`${name}: parameter ${param} must be a numeric array, scalar, or Matrix`);
  }
  if (mat.length === 0) return { rows: 0, cols: 0, data: [] };
  const cols = Array.isArray(mat[0]) ? mat[0].length : 0;
  if (cols === 0) return { rows: 0, cols: 0, data: [] };
  const data = mat.map((r: unknown) => {
    if (!Array.isArray(r) || r.length !== cols) {
      throw new RangeError(`${name}: parameter ${param} must be rectangular`);
    }
    return r.map((v: unknown) => {
      if (typeof v !== 'number') {
        throw new TypeError(`${name}: parameter ${param} must contain only numbers`);
      }
      if (!Number.isFinite(v)) {
        throw new RangeError(`${name}: parameter ${param} contains non-finite value`);
      }
      return v;
    });
  });
  return { rows: data.length, cols, data };
}

/**
 * Normalize and validate state-space matrices `(A, B, C, D)` into consistent 2D arrays,
 * matching `scipy.signal.abcd_normalize`.
 *
 * Omitted (`null`/`undefined`) or empty matrices are filled with zero matrices of compatible
 * dimensions `(n x n)`, `(n x p)`, `(q x n)`, `(q x p)`. Throws `RangeError` if a required
 * dimension is under-determined or if matrix shapes are incompatible.
 *
 * @param A - State matrix (`n x n`), optional
 * @param B - Input matrix (`n x p`), optional
 * @param C - Output matrix (`q x n`), optional
 * @param D - Feedthrough matrix (`q x p`), optional
 * @returns Normalized `{ A, B, C, D }` 2D numeric arrays
 *
 * @example
 * abcdNormalize([[-1]], [[1]], [[1]], null);
 * // => { A: [[-1]], B: [[1]], C: [[1]], D: [[0]] }
 */
export function abcdNormalize(
  A?: AbcdMatrixInput,
  B?: AbcdMatrixInput,
  C?: AbcdMatrixInput,
  D?: AbcdMatrixInput
): NormalizedStateSpace {
  const aUndef = A === null || A === undefined;
  const bUndef = B === null || B === undefined;
  const cUndef = C === null || C === undefined;
  const dUndef = D === null || D === undefined;

  if (aUndef && bUndef && cUndef) {
    throw new RangeError(
      'abcdNormalize: dimension n is undefined when A, B, and C are all omitted'
    );
  }
  if (bUndef && dUndef) {
    throw new RangeError('abcdNormalize: dimension p is undefined when both B and D are omitted');
  }
  if (cUndef && dUndef) {
    throw new RangeError('abcdNormalize: dimension q is undefined when both C and D are omitted');
  }

  const a2 = atleast2D(A, 'abcdNormalize', 'A');
  const b2 = atleast2D(B, 'abcdNormalize', 'B');
  const c2 = atleast2D(C, 'abcdNormalize', 'C');
  const d2 = atleast2D(D, 'abcdNormalize', 'D');

  const n = a2.rows || b2.rows || c2.cols;
  const p = b2.cols || d2.cols;
  const q = c2.rows || d2.rows;

  const An = a2.rows * a2.cols === 0 ? zerosMat(n, n) : a2.data;
  const Bn = b2.rows * b2.cols === 0 ? zerosMat(n, p) : b2.data;
  const Cn = c2.rows * c2.cols === 0 ? zerosMat(q, n) : c2.data;
  const Dn = d2.rows * d2.cols === 0 ? zerosMat(q, p) : d2.data;

  const aRows = An.length;
  const aCols = aRows > 0 ? An[0].length : n;
  const bRows = Bn.length;
  const bCols = bRows > 0 ? Bn[0].length : p;
  const cRows = Cn.length;
  const cCols = cRows > 0 ? Cn[0].length : n;
  const dRows = Dn.length;
  const dCols = dRows > 0 ? Dn[0].length : p;

  if (aRows !== n || aCols !== n) {
    throw new RangeError(
      `abcdNormalize: parameter A has shape (${aRows}, ${aCols}) but expected (${n}, ${n})`
    );
  }
  if (bRows !== n || bCols !== p) {
    throw new RangeError(
      `abcdNormalize: parameter B has shape (${bRows}, ${bCols}) but expected (${n}, ${p})`
    );
  }
  if (cRows !== q || cCols !== n) {
    throw new RangeError(
      `abcdNormalize: parameter C has shape (${cRows}, ${cCols}) but expected (${q}, ${n})`
    );
  }
  if (dRows !== q || dCols !== p) {
    throw new RangeError(
      `abcdNormalize: parameter D has shape (${dRows}, ${dCols}) but expected (${q}, ${p})`
    );
  }

  return { A: An, B: Bn, C: Cn, D: Dn };
}

/**
 * SciPy-named alias of {@link abcdNormalize} (`scipy.signal.abcd_normalize`).
 *
 * @param A - State matrix (`n x n`), optional
 * @param B - Input matrix (`n x p`), optional
 * @param C - Output matrix (`q x n`), optional
 * @param D - Feedthrough matrix (`q x p`), optional
 * @returns Normalized `{ A, B, C, D }` 2D numeric arrays
 */
export const abcd_normalize = abcdNormalize;

// ---------------------------------------------------------------------------
// Internal TF <-> SS <-> ZPK kernels (strictly proper & proper, SISO & MIMO)
// ---------------------------------------------------------------------------

/** Convert a SISO proper transfer function `(num, den)` to controllable canonical state-space. */
export function tfToSsSisoRaw(
  numInput: ControlVectorInput,
  denInput: ControlVectorInput
): NormalizedStateSpace {
  const rawNum = toFiniteVector(numInput, 'tfToSs');
  const rawDen = toFiniteVector(denInput, 'tfToSs');
  const den = trimPoly(rawDen);
  if (den.length === 0 || den[0] === 0) {
    throw new RangeError('tfToSs: denominator leading coefficient must be non-zero');
  }
  const a0 = den[0];
  const an = den.map((v) => v / a0);
  const numTrimmed = trimPoly(rawNum);
  const bn = numTrimmed.map((v) => v / a0);
  if (bn.length > an.length) {
    throw new RangeError('tfToSs: transfer function must be proper (deg(num) <= deg(den))');
  }
  const n = an.length - 1;
  if (n === 0) {
    return { A: [], B: [], C: [], D: [[bn[bn.length - 1] ?? 0]] };
  }
  const padded = new Array<number>(an.length - bn.length).fill(0).concat(bn);
  const d = padded[0];
  const A = zerosMat(n, n);
  const B = zerosMat(n, 1);
  const C = zerosMat(1, n);
  for (let j = 0; j < n; j++) A[0][j] = -an[j + 1];
  for (let i = 1; i < n; i++) A[i][i - 1] = 1;
  B[0][0] = 1;
  for (let j = 0; j < n; j++) C[0][j] = padded[j + 1] - d * an[j + 1];
  return { A, B, C, D: [[d]] };
}

/** Convert a MIMO proper transfer-function matrix `(numMatrix, denMatrix)` (`p x m`) into state-space. */
export function tfToSsMimoRaw(
  numMatrix: readonly (readonly (readonly number[])[])[],
  denMatrix: readonly (readonly (readonly number[])[])[]
): NormalizedStateSpace {
  const outputs = numMatrix.length;
  const inputs = outputs > 0 ? numMatrix[0].length : 0;
  if (outputs === 1 && inputs === 1) {
    return tfToSsSisoRaw(numMatrix[0][0], denMatrix[0][0]);
  }
  let A: number[][] = [];
  let B: number[][] = [];
  let C: number[][] = zerosMat(outputs, 0);
  const D: number[][] = zerosMat(outputs, inputs);

  for (let i = 0; i < outputs; i++) {
    for (let j = 0; j < inputs; j++) {
      const cell = tfToSsSisoRaw(numMatrix[i][j], denMatrix[i][j]);
      D[i][j] = cell.D[0][0];
      const ni = cell.A.length;
      if (ni === 0) continue;
      const prevN = A.length;
      A = prevN === 0 ? cell.A : blockDiagMat(A, cell.A);
      const bBlock = zerosMat(ni, inputs);
      for (let r = 0; r < ni; r++) bBlock[r][j] = cell.B[r][0];
      B = prevN === 0 ? bBlock : vcatMat(B, bBlock);
      const cBlock = zerosMat(outputs, ni);
      for (let c = 0; c < ni; c++) cBlock[i][c] = cell.C[0][c];
      C = prevN === 0 ? cBlock : hcatMat(C, cBlock);
    }
  }
  if (A.length === 0) {
    return { A: [], B: [], C: [], D };
  }
  return { A, B, C, D };
}

/**
 * Convert a single input/output slice of `(A, B, C, D)` into `{ num, den }` (monic `den`).
 * Uses eigenvalue-based characteristic polynomials with Markov-parameter relative-degree
 * verification to avoid catastrophic cancellation on leading numerator coefficients.
 */
export function ssToTfSisoRaw(
  A: readonly (readonly number[])[],
  B: readonly (readonly number[])[],
  C: readonly (readonly number[])[],
  D: readonly (readonly number[])[],
  inputIndex = 0,
  outputIndex = 0
): { num: number[]; den: number[] } {
  const n = A.length;
  const d = D[outputIndex][inputIndex];
  if (n === 0) {
    return { num: [d], den: [1] };
  }
  const den = charPolyFromMatrix(A);
  const bCol = new Array<number>(n);
  const cRow = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    bCol[i] = B[i][inputIndex];
    cRow[i] = C[outputIndex][i];
  }
  const shifted = A.map((row, i) => row.map((v, j) => v - bCol[i] * cRow[j]));
  const base = charPolyFromMatrix(shifted);
  const numRaw = base.map((v, k) => v + (d - 1) * den[k]);

  // Verify leading numerator sparsity against Markov parameters (D, C B, C A B, ...).
  let relDeg = 0;
  if (d === 0) {
    const aNorm = A.reduce(
      (mx, r) =>
        Math.max(
          mx,
          r.reduce((s, v) => s + Math.abs(v), 0)
        ),
      0
    );
    const bNorm = bCol.reduce((s, v) => s + Math.abs(v), 0);
    const cNorm = cRow.reduce((s, v) => s + Math.abs(v), 0);
    let vVec = bCol.slice();
    let found = false;
    for (let k = 1; k <= n; k++) {
      let markov = 0;
      for (let i = 0; i < n; i++) markov += cRow[i] * vVec[i];
      const scale = cNorm * bNorm * Math.pow(Math.max(1, aNorm), k - 1);
      if (Math.abs(markov) > 1e-12 * Math.max(1, scale)) {
        relDeg = k;
        found = true;
        break;
      }
      // vVec = A * vVec
      const next = new Array<number>(n).fill(0);
      for (let i = 0; i < n; i++) {
        let acc = 0;
        for (let j = 0; j < n; j++) acc += A[i][j] * vVec[j];
        next[i] = acc;
      }
      vVec = next;
    }
    if (!found) {
      return { num: [0], den };
    }
  }

  for (let k = 0; k < relDeg; k++) numRaw[k] = 0;
  const maxMag = Math.max(1, ...den.map((v) => Math.abs(v)), ...numRaw.map((v) => Math.abs(v)));
  const cleaned = numRaw.map((v) => (Math.abs(v) < 1e-13 * maxMag ? 0 : v));
  return { num: trimPoly(cleaned), den };
}

/** Convert a transfer function `(num, den)` to `{ z, p, k }` via companion-matrix roots. */
export function tfToZpkRaw(numInput: ControlVectorInput, denInput: ControlVectorInput): ZpkRecord {
  const num = trimPoly(toFiniteVector(numInput, 'tf2zpk'));
  const den = trimPoly(toFiniteVector(denInput, 'tf2zpk'));
  if (den.length === 0 || den[0] === 0) {
    throw new RangeError('tf2zpk: denominator leading coefficient must be non-zero');
  }
  const k = num[0] / den[0];
  const z = num.length === 1 && num[0] === 0 ? [] : polyRootsReal(num);
  const p = polyRootsReal(den);
  return { z, p, k };
}

/** Convert `{ z, p, k }` to monic-denominator real `{ num, den }`. */
export function zpkToTfRaw(
  zeros: readonly ControlComplexInput[],
  poles: readonly ControlComplexInput[],
  gain: number,
  name = 'zpkToTf'
): { num: number[]; den: number[] } {
  if (typeof gain !== 'number' || !Number.isFinite(gain)) {
    throw new RangeError(`${name}: gain must be a finite number`);
  }
  const zPts = zeros.map((v) => toComplexPoint(v, name));
  const pPts = poles.map((v) => toComplexPoint(v, name));
  const num = ctrlPolyScale(polyFromRootsReal(zPts, name), gain);
  const den = polyFromRootsReal(pPts, name);
  return { num, den };
}

/**
 * Convert a state-space representation `(A, B, C, D)` to zeros, poles, and gain,
 * matching `scipy.signal.ss2zpk`.
 *
 * Poles are computed directly as eigenvalues of `A`; zeros and gain are extracted
 * from the SISO transfer function of the selected `input` channel.
 *
 * @param A - State matrix (`n x n`)
 * @param B - Input matrix (`n x m`)
 * @param C - Output matrix (`1 x n`)
 * @param D - Feedthrough matrix (`1 x m`)
 * @param input - Input channel index for multi-input systems (default `0`)
 * @returns `{ z, p, k }` zeros, poles, and gain
 *
 * @example
 * ss2zpk([[-3, -2], [1, 0]], [[1], [0]], [[0, 1]], [[0]]);
 * // => { z: [], p: [{ re: -2, im: 0 }, { re: -1, im: 0 }], k: 1 }
 */
export function ss2zpk(
  A: AbcdMatrixInput,
  B: AbcdMatrixInput,
  C: AbcdMatrixInput,
  D: AbcdMatrixInput,
  input = 0
): ZpkRecord {
  const norm = abcdNormalize(A, B, C, D);
  const q = norm.C.length || norm.D.length;
  const p = norm.B.length > 0 ? norm.B[0].length : norm.D.length > 0 ? norm.D[0].length : 0;
  if (q !== 1) {
    throw new RangeError(`ss2zpk: only single-output systems are supported (got ${q} outputs)`);
  }
  if (!Number.isInteger(input) || input < 0 || input >= p) {
    throw new RangeError(`ss2zpk: input index ${input} out of range [0, ${p - 1}]`);
  }
  const poles = matrixEigvals(norm.A);
  const { num } = ssToTfSisoRaw(norm.A, norm.B, norm.C, norm.D, input, 0);
  if (num.length === 1 && num[0] === 0) {
    return { z: [], p: poles, k: 0 };
  }
  return {
    z: polyRootsReal(num),
    p: poles,
    k: num[0],
  };
}

/**
 * Convert zero-pole-gain representation `(z, p, k)` to controllable canonical state-space,
 * matching `scipy.signal.zpk2ss`.
 *
 * Throws `RangeError` if the transfer function is improper (`z.length > p.length`) or if
 * complex roots do not appear in conjugate pairs.
 *
 * @param z - Array of zeros (real or complex)
 * @param p - Array of poles (real or complex)
 * @param k - Scalar gain
 * @returns State-space realization `{ A, B, C, D }`
 *
 * @example
 * zpk2ss([-1], [-2, -3], 4);
 * // => { A: [[-5, -6], [1, 0]], B: [[1], [0]], C: [[4, 4]], D: [[0]] }
 */
export function zpk2ss(
  z: readonly ControlComplexInput[],
  p: readonly ControlComplexInput[],
  k: number
): NormalizedStateSpace {
  if (!Array.isArray(z) || !Array.isArray(p)) {
    throw new TypeError('zpk2ss: z and p must be arrays');
  }
  if (typeof k !== 'number' || !Number.isFinite(k)) {
    throw new RangeError(`zpk2ss: gain k must be a finite number, got ${String(k)}`);
  }
  if (z.length > p.length) {
    throw new RangeError(
      `zpk2ss: transfer function must be proper (got ${z.length} zeros and ${p.length} poles)`
    );
  }
  const { num, den } = zpkToTfRaw(z, p, k, 'zpk2ss');
  return tfToSsSisoRaw(num, den);
}

/** Discretize a continuous state-space realization with any {@link DiscretizeMethod} (handling `n = 0`). */
export function discretizeSsRaw(
  sys: NormalizedStateSpace,
  dt: number,
  method: DiscretizeMethod = 'zoh'
): NormalizedStateSpace {
  if (typeof dt !== 'number' || !Number.isFinite(dt) || dt <= 0) {
    throw new RangeError(`toDiscrete: dt must be a finite positive number, got ${dt}`);
  }
  const n = sys.A.length;
  const m = n > 0 ? sys.B[0].length : sys.D.length > 0 ? sys.D[0].length : 0;
  if (n === 0) {
    return { A: [], B: [], C: [], D: cloneMat(sys.D) };
  }
  if (method === 'zoh') {
    const big = zerosMat(n + m, n + m);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) big[i][j] = sys.A[i][j] * dt;
      for (let j = 0; j < m; j++) big[i][n + j] = sys.B[i][j] * dt;
    }
    const E = matrixExp(big);
    return {
      A: E.slice(0, n).map((r) => r.slice(0, n)),
      B: E.slice(0, n).map((r) => r.slice(n, n + m)),
      C: cloneMat(sys.C),
      D: cloneMat(sys.D),
    };
  }
  if (method === 'bilinear') {
    const inv = invertMatrix(addMat(eyeMat(n), scaleMat(sys.A, -dt / 2)), 'toDiscrete');
    const Ad = mulMat(inv, addMat(eyeMat(n), scaleMat(sys.A, dt / 2)));
    const Bd = scaleMat(mulMat(inv, sys.B), dt);
    const Cd = mulMat(sys.C, inv);
    const Dd = addMat(sys.D, scaleMat(mulMat(sys.C, Bd), 0.5));
    return { A: Ad, B: Bd, C: Cd, D: Dd };
  }
  if (method === 'euler') {
    return {
      A: addMat(eyeMat(n), scaleMat(sys.A, dt)),
      B: scaleMat(sys.B, dt),
      C: cloneMat(sys.C),
      D: cloneMat(sys.D),
    };
  }
  if (method === 'foh' || method === 'impulse') return cont2discrete(sys, dt, method);
  throw new RangeError(`toDiscrete: unknown method '${String(method)}'`);
}
