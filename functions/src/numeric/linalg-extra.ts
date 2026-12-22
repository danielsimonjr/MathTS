/**
 * Structured-matrix constructors + log-determinant (Wave C / bridges C2, C5).
 *
 * The constructors are pure index math; `logdet` reuses the matrix package's LU
 * (the same primitive `det`/`inv` acceleration uses) rather than re-implementing
 * elimination. These are the connectors the gap analysis flagged: Vandermonde ↔
 * interpolation, circulant ↔ FFT, companion ↔ polynomial roots, `logdet` ↔
 * Gaussian likelihoods (stats).
 */
import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../matrix-functions/acceleration/native-matrix-rows.js';
import { DenseMatrix, lu, matrixSchur } from '@danielsimonjr/mathts-matrix';
import { arithmeticFactories } from '@danielsimonjr/mathts-arithmetic/internal';
import { correctEigs } from '../matrix-functions/acceleration/native-det-eigs.js';
import { multiply as _multiplyRaw } from '@danielsimonjr/mathts-arithmetic/internal';
import {
  numberVector,
  type VectorMatrix,
  vectorMatrixEntries,
} from '@danielsimonjr/mathts-matrix/internal';
import { mathTyped } from '@danielsimonjr/mathts-core';
import { matrixResult, matrixVector, type OutputMatrix } from '../shared/vector-transform.js';
import { assertAllocSize } from '../shared/limits.js';

const _inv = arithmeticFactories.inverse as (m: number[][]) => number[][];
const _eigs = (m: number[][]) =>
  correctEigs(
    m,
    undefined,
    arithmeticFactories.eigs as (m: unknown, opts?: unknown) => unknown
  ) as {
    values: Array<number | { re: number; im: number }>;
    eigenvectors?: unknown;
  };
const _multiply = _multiplyRaw as (a: number[][], b: number[][]) => number[][];
const _qr = arithmeticFactories.qr as (m: number[][]) => {
  Q: number[][];
  R: number[][];
};

const transposeArr = (A: number[][]): number[][] => A[0].map((_, j) => A.map((r) => r[j]));

/**
 * Real Schur decomposition `M = U S Uᵀ` (U orthogonal, S quasi-upper-triangular),
 * delegated to the matrix package's hardened `matrixSchur` — Householder reduction
 * to upper Hessenberg followed by **Francis double-shift** implicit QR with
 * exceptional-shift stall breaking (Golub & Van Loan §7.5). The earlier homegrown
 * single-shift QR here (no Hessenberg reduction) stalled on non-symmetric `B⁻¹A`
 * pencils — e.g. it threw "failed to converge" on `A=[[1,2,0],[0,3,1],[1,0,4]]`,
 * `B=diag(2,1,3)` (all-real spectrum). Routing to the maintained, oracle-pinned
 * matrix-layer primitive is the native-accel pattern (prefer the matrix
 * decomposition over a second, weaker copy).
 */
function realSchur(M: number[][]): { U: number[][]; S: number[][] } {
  const { Q, T } = matrixSchur(DenseMatrix.fromArray(M));
  return { U: Q.toArray(), S: T.toArray() };
}

type Vec = readonly number[] | Float64Array;
type InputVector = Vec | VectorMatrix;

function entries(name: string, input: InputVector): number[] {
  return numberVector(name, matrixVector(input) ? vectorMatrixEntries(name, input) : input);
}

/**
 * Generalized eigenvalues of the pencil `A x = λ B x` (B nonsingular), via the
 * eigendecomposition of `B⁻¹A` — reusing `inv`, `multiply`, and the corrected
 * `eigs` (Hessenberg + Francis double-shift). Eigenvalues match
 * `scipy.linalg.eig(A, B)` across real, complex-pair and clustered spectra. For
 * a *singular* or numerically near-singular `B` this squaring-free QZ formulation
 * breaks down; extracting the pencil eigenvalues directly from the {@link qz}
 * factors (`diag AA / diag BB`, with 2×2-block handling for complex pairs) is the
 * future enhancement for that regime.
 */
export function generalizedEig(
  AInput: NativeMatrixInput<readonly number[][]>,
  BInput: NativeMatrixInput<readonly number[][]>
): { values: Array<number | { re: number; im: number }>; eigenvectors?: unknown } {
  const B: readonly number[][] = nativeMatrixRows(BInput);
  const A: readonly number[][] = nativeMatrixRows(AInput);
  const Binv = _inv(B as number[][]);
  const M = _multiply(Binv, A as number[][]);
  return _eigs(M);
}

export { tril, triu } from '../matrix-functions/shape/triangular-part.js';

/** Options for {@link vander}. */
export interface VanderOptions {
  /** Number of columns in the output (non-negative integer; defaults to `x.length`). */
  N?: number;
  /** Alias for {@link N}. */
  n?: number;
  /** If `true`, powers increase left-to-right `0 .. N-1`; if `false` (default), decrease `N-1 .. 0`. */
  increasing?: boolean;
}

const VANDER_ALLOWED_OPTIONS = new Set(['N', 'n', 'increasing']);

/**
 * Vandermonde matrix of `x`: column `j` is `xᵢ` to a power. With `increasing`
 * false (default, NumPy convention) column `j` is `xᵢ^(N-1-j)`; `N` defaults to
 * `x.length`.
 *
 * Accepts either positional arguments `vander(x, N?, increasing?)` or an options
 * object `vander(x, { N?, increasing? })`.
 */
export const vander = /* @__PURE__ */ mathTyped('vander', {
  any: vanderValue,
  'any, any': vanderValue,
  'any, any, boolean': vanderValue,
}) as {
  (x: Vec, n?: number | VanderOptions, increasing?: boolean): number[][];
  (x: VectorMatrix, n?: number | VanderOptions, increasing?: boolean): OutputMatrix;
};

function vanderValue(
  x: InputVector,
  nOrOptions?: number | VanderOptions,
  increasingArg?: boolean
): number[][] | OutputMatrix {
  const v = entries('vander', x);
  let rawN: unknown;
  let increasing = false;

  if (
    typeof nOrOptions === 'object' &&
    nOrOptions !== null &&
    !Array.isArray(nOrOptions) &&
    !ArrayBuffer.isView(nOrOptions)
  ) {
    if (increasingArg !== undefined) {
      throw new TypeError('vander: cannot pass positional increasing flag after options object');
    }
    const opts = nOrOptions as Record<string, unknown>;
    for (const key of Object.keys(opts)) {
      if (!VANDER_ALLOWED_OPTIONS.has(key)) {
        throw new TypeError(`vander: unknown option "${key}"`);
      }
    }
    if (opts.N !== undefined && opts.n !== undefined && opts.N !== opts.n) {
      throw new TypeError('vander: options N and n disagree');
    }
    rawN = opts.N !== undefined ? opts.N : opts.n;
    if (opts.increasing !== undefined) {
      if (typeof opts.increasing !== 'boolean') {
        throw new TypeError('vander: increasing must be a boolean');
      }
      increasing = opts.increasing;
    }
  } else {
    rawN = nOrOptions;
    if (increasingArg !== undefined) {
      if (typeof increasingArg !== 'boolean') {
        throw new TypeError('vander: increasing must be a boolean');
      }
      increasing = increasingArg;
    }
  }

  let N: number;
  if (rawN === undefined) {
    N = v.length;
  } else if (typeof rawN === 'number' && Number.isInteger(rawN) && rawN >= 0) {
    N = rawN;
  } else {
    throw new TypeError('vander: N must be a non-negative integer');
  }

  assertAllocSize('vander', [v.length, N]);
  const result = v.map((xi) =>
    Array.from({ length: N }, (_, j) => Math.pow(xi, increasing ? j : N - 1 - j))
  );
  return matrixVector(x) ? matrixResult(x, result, [v.length, N]) : result;
}

/**
 * Toeplitz matrix: first column `c`, first row `r` (defaults to `c`). Constant
 * along each diagonal. `T[i][j] = c[i-j]` for `i ≥ j`, else `r[j-i]`.
 */
export const toeplitz = /* @__PURE__ */ mathTyped('toeplitz', {
  any: toeplitzValue,
  'any, any': toeplitzValue,
}) as {
  (c: Vec, r?: Vec): number[][];
  (c: VectorMatrix, r?: InputVector): OutputMatrix;
  (c: Vec, r: VectorMatrix): OutputMatrix;
};

function toeplitzValue(c: InputVector, r?: InputVector): number[][] | OutputMatrix {
  const col = entries('toeplitz', c);
  const row = r === undefined ? col : entries('toeplitz', r);
  const m = col.length;
  const n = row.length;
  const result = Array.from({ length: m }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i >= j ? col[i - j] : row[j - i]))
  );
  return matrixVector(c)
    ? matrixResult(c, result, [m, n])
    : matrixVector(r)
      ? matrixResult(r, result, [m, n])
      : result;
}

/** Circulant matrix: each row is the previous one rotated right by one. */
export const circulant = /* @__PURE__ */ mathTyped('circulant', { any: circulantValue }) as {
  (c: Vec): number[][];
  (c: VectorMatrix): OutputMatrix;
};

function circulantValue(c: InputVector): number[][] | OutputMatrix {
  const col = entries('circulant', c);
  const n = col.length;
  const result = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => col[(i - j + n) % n])
  );
  return matrixVector(c) ? matrixResult(c, result, [n, n]) : result;
}

/**
 * Companion matrix of a monic-normalized polynomial given by coefficients
 * `[a₀, a₁, …, a_n]` (highest degree first, NumPy `np.companion` convention).
 * Its eigenvalues are the polynomial's roots.
 */
export const companion = /* @__PURE__ */ mathTyped('companion', { any: companionValue }) as {
  (coeffs: Vec): number[][];
  (coeffs: VectorMatrix): OutputMatrix;
};

function companionValue(coeffs: InputVector): number[][] | OutputMatrix {
  const a = entries('companion', coeffs);
  const n = a.length - 1;
  if (n < 1) throw new Error('companion: need at least 2 coefficients');
  if (a[0] === 0) throw new Error('companion: leading coefficient must be nonzero');
  const C: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let j = 0; j < n; j++) {
    const val = -a[j + 1] / a[0];
    C[0][j] = val === 0 ? 0 : val;
  }
  for (let i = 1; i < n; i++) C[i][i - 1] = 1;
  return matrixVector(coeffs) ? matrixResult(coeffs, C, [n, n]) : C;
}

export { laplacianMatrix } from '@danielsimonjr/mathts-geometry/internal';

/**
 * Natural log of the absolute determinant via LU (the `logabsdet` component of
 * `numpy.linalg.slogdet`), stable where `log(det(A))` would overflow. Returns
 * `{ sign, value }` with `det = sign · exp(value)`.
 */
export function logdet(AInput: NativeMatrixInput<readonly number[][]>): {
  sign: number;
  value: number;
} {
  const A: readonly number[][] = nativeMatrixRows(AInput);
  const { U, P } = lu(DenseMatrix.fromArray(A as number[][])) as {
    U: { toArray(): number[][] };
    P: number[];
  };
  const Ud = U.toArray();
  // permutation parity → sign
  const seen = new Array<boolean>(P.length).fill(false);
  let sign = 1;
  for (let i = 0; i < P.length; i++) {
    if (seen[i]) continue;
    let j = i;
    let len = 0;
    while (!seen[j]) {
      seen[j] = true;
      j = P[j];
      len++;
    }
    if (len % 2 === 0) sign = -sign;
  }
  let value = 0;
  for (let i = 0; i < Ud.length; i++) {
    const u = Ud[i][i];
    if (u < 0) sign = -sign;
    value += Math.log(Math.abs(u));
  }
  return { sign, value };
}

/**
 * Generalized (QZ) Schur decomposition of the pencil `(A, B)` with `B` nonsingular:
 * returns orthogonal `Q`, `Z` and upper-(quasi-)triangular `AA`, `BB` with
 * `A = Q·AA·Zᵀ` and `B = Q·BB·Zᵀ`. Built from the real Schur of `B⁻¹A` (= Z S Zᵀ) and
 * the QR of `B·Z` (= Q·BB): then `AA = Qᵀ·A·Z`. The Schur step is the hardened
 * Hessenberg + Francis double-shift `matrixSchur` (see {@link realSchur}), so `qz`
 * no longer stalls on non-symmetric `B⁻¹A` pencils; matches the decomposition
 * contract of `scipy.linalg.qz` (the factors are not unique).
 */
export function qz(
  AInput: NativeMatrixInput<readonly number[][]>,
  BInput: NativeMatrixInput<readonly number[][]>
): { AA: number[][]; BB: number[][]; Q: number[][]; Z: number[][] } {
  const B: readonly number[][] = nativeMatrixRows(BInput);
  const A: readonly number[][] = nativeMatrixRows(AInput);
  const Aa = A as number[][];
  const Bb = B as number[][];
  const M = _multiply(_inv(Bb), Aa);
  const { U: Z } = realSchur(M); // M = Z S Zᵀ
  const { Q, R } = _qr(_multiply(Bb, Z)); // B·Z = Q·R  ⇒ BB = Qᵀ·B·Z = R
  const Qt = transposeArr(Q);
  const AA = _multiply(_multiply(Qt, Aa), Z); // Qᵀ·A·Z
  return { AA, BB: R, Q, Z };
}
