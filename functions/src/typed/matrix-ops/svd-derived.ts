import { arraySize, DimensionError } from '@danielsimonjr/mathts-core/internal';
import {
  cond as matrixCond,
  norm2 as matrixNorm2,
  normFro as matrixNormFro,
  lowRankApprox as matrixLowRankApprox,
  singularValues as matrixSingularValues,
  matrixPinv,
  type CondNorm,
  type PinvOptions,
  DenseMatrix,
  SparseMatrix,
  isDenseMatrix,
  isSparseMatrix,
} from '@danielsimonjr/mathts-matrix';
import {
  mathTyped,
  BigNumber,
  Complex,
  Fraction,
  Unit,
  isUnit,
  norm2 as coreNorm2,
} from '@danielsimonjr/mathts-core';
import {
  collectionSize,
  isNumberMatrix,
  sparseToArray,
  type SparseLike,
  denseOfSize,
  sparseOfSize,
} from '@danielsimonjr/mathts-matrix/internal';
import { factoryScope } from '@danielsimonjr/mathts-arithmetic/internal';

// =============================================================================
// 10. Typed SVD-derived matrix operations (Slice 5.2)
// =============================================================================

/**
 * Compute the Moore-Penrose pseudoinverse of a DenseMatrix (Option A — Slice 4.2 primitive).
 *
 * Delegates to the DenseMatrix-based `matrixPinv` from `@danielsimonjr/mathts-matrix`,
 * which uses full SVD with `rcond · max(S)` singular-value thresholding.
 *
 * @example
 * const A = DenseMatrix.fromArray([[1,2],[3,4],[5,6]]);
 * const Ap = pinv(A);           // shape 2x3
 * const Ap2 = pinv(A, { rcond: 1e-6 });
 */
export const pinv = mathTyped('pinv', {
  // The pseudo-inverse of a nonzero scalar is its reciprocal; of zero, zero (mathjs). Each
  // scalar type keeps its type, so BigNumber and Fraction stay exact.
  number: (x: number): number => (x === 0 ? 0 : 1 / x),
  BigNumber: (x: BigNumber): BigNumber => (x.isZero() ? x : new BigNumber(1).divide(x)),
  Fraction: (x: Fraction): Fraction => (x.isZero() ? x : x.inverse()),
  Complex: complexPseudoInverse,
  // A native DenseMatrix goes to the SVD path. A boxed matrix (from `matrix()`) of numbers goes
  // to the same path and keeps its class; one with another entry type takes the generic path.
  DenseMatrix: (A: Parameters<typeof matrixPinv>[0]) =>
    isDenseMatrix(A) ? matrixPinv(A) : pinvBoxed(A),
  // A sparse matrix gives a sparse matrix of its own kind (mathjs), as `expm` does (#1264).
  SparseMatrix: pinvSparse,
  'DenseMatrix, Object': (A: Parameters<typeof matrixPinv>[0], opts: PinvOptions) =>
    isDenseMatrix(A) ? matrixPinv(A, opts) : pinvBoxed(A, opts),
  // Array in → Array out (mathjs convention). The size of the Array decides the shape of the
  // result, as for a matrix: `[]` gives `[]`, and a vector gives a vector.
  Array: (A: unknown[]) => pinvOfSize(A, arraySize(A)).data,
  'Array, Object': (A: unknown[], opts: PinvOptions) => pinvOfSize(A, arraySize(A), opts).data,
});

/**
 * The pseudo-inverse of a complex scalar: 0 for 0, else 1/z. Both parts are scaled by the larger
 * magnitude first, so |z|² neither overflows (z = 1e300 + 1e300i) nor underflows
 * (z = 1e-310i), as it does in the textbook z̄/|z|².
 *
 * @param z - The complex scalar.
 * @returns Its reciprocal, or 0 + 0i.
 */
function complexPseudoInverse(z: Complex): Complex {
  if (z.re === 0 && z.im === 0) return new Complex(0, 0);
  const s = Math.max(Math.abs(z.re), Math.abs(z.im));
  if (!Number.isFinite(s)) return new Complex(1, 0).divide(z);
  const a = z.re / s;
  const b = z.im / s;
  const d = a * a + b * b;
  return new Complex(a / d / s, -b / d / s);
}

/**
 * The pseudo-inverse of a boxed dense matrix (from `matrix()`), in the boxed class. The size
 * comes from `collectionSize`, because the nested entries of a matrix with a zero axis do not
 * show it.
 *
 * @param A - The boxed matrix.
 * @param opts - Options for a matrix of numbers.
 * @returns A boxed matrix of the size that {@link pinvOfSize} gives.
 */
function pinvBoxed(A: unknown, opts?: PinvOptions): unknown {
  const { data, size } = pinvOfSize(
    (A as { toArray(): unknown[] }).toArray(),
    collectionSize(A),
    opts
  );
  return denseOfSize(data, size);
}

/**
 * The nested pseudo-inverse of a matrix and its size. A 2-D argument of size m x n gives n x m.
 * A 1-D argument of length n is one row, and its result is the vector of length n (mathjs:
 * `pinv(matrix([3, 4]))` has size `[2]`). The size of the argument decides, never the entries.
 *
 * @param entries - The nested entries of the argument.
 * @param size - The size of the argument.
 * @param opts - Options for a matrix of numbers.
 * @returns The nested entries and the size of the pseudo-inverse.
 */
function pinvOfSize(
  entries: unknown[],
  size: readonly number[],
  opts?: PinvOptions
): { data: unknown[]; size: number[] } {
  if (size.length === 1) {
    const n = size[0];
    return { data: pinvData([entries], 1, n, opts).map((row) => row[0]), size: [n] };
  }
  const [rows, cols] = size;
  return { data: pinvData(entries as unknown[][], rows, cols, opts), size: [cols, rows] };
}

/**
 * The nested pseudo-inverse of a matrix. The size of the matrix decides the empty case: a matrix
 * with a zero axis holds no entry, `DenseMatrix.fromArray` holds no empty axis, and the result
 * is `cols` rows of no entry (so `[]` for a 3 x 0 matrix).
 *
 * @param nested - The nested entries of the matrix.
 * @param rows - Rows of the matrix.
 * @param cols - Columns of the matrix.
 * @param opts - Options for a matrix of numbers.
 * @returns The nested pseudo-inverse, `cols` x `rows`.
 * @throws TypeError when options come with an entry that is not a number.
 */
function pinvData(nested: unknown[][], rows: number, cols: number, opts?: PinvOptions): number[][] {
  if (rows * cols === 0) return Array.from({ length: cols }, () => []);
  if (isNumberMatrix(nested)) {
    return matrixPinv(DenseMatrix.fromArray(nested), opts).toArray() as number[][];
  }
  if (opts !== undefined) {
    throw new TypeError('pinv: the rcond option applies only to a matrix of numbers');
  }
  return genericPinv(nested) as number[][];
}

/**
 * The pseudo-inverse of a sparse matrix, as a sparse matrix of the same kind: the public CSR
 * `SparseMatrix` gives a `SparseMatrix`, and a boxed CSC matrix gives a boxed CSC matrix.
 *
 * @param A - A sparse matrix of either kind.
 * @returns The sparse pseudo-inverse, n x m for an m x n argument.
 */
function pinvSparse(A: SparseLike) {
  const [rows, cols] = collectionSize(A);
  const data = pinvData(sparseToArray(A), rows, cols);
  if (isSparseMatrix(A)) {
    return SparseMatrix.fromDense(
      rows * cols === 0 ? DenseMatrix.zeros(cols, rows) : DenseMatrix.fromArray(data)
    );
  }
  return sparseOfSize(data, [cols, rows]);
}

/**
 * The pseudo-inverse of a matrix with a non-number entry (Complex, Fraction or BigNumber).
 * The real SVD path cannot hold such an entry, so this path uses the mathjs rank
 * factorization, which uses the generic arithmetic (#1040).
 */
function genericPinv(A: unknown[][]): unknown {
  const factoryPinv = (factoryScope as { pinv?: (m: unknown[][]) => unknown }).pinv;
  if (typeof factoryPinv !== 'function') {
    throw new Error('pinv: the generic pinv factory is not registered');
  }
  return factoryPinv(A);
}

/** Normalize a native DenseMatrix or boxed matrix to an input accepted by matrix kernels. */
function asCondOrNormInput(A: unknown): DenseMatrix | number[][] {
  return isDenseMatrix(A) ? A : (A as { toArray(): number[][] }).toArray();
}

/**
 * Compute the condition number of a matrix in the specified norm (default: 2-norm `σ_max / σ_min`).
 *
 * Supports `p` values `2` (default), `1`, `-1`, `-2`, `Infinity` / `'inf'`, `-Infinity` / `'-inf'`,
 * and `'fro'`, or an options object `{ p }`. Returns `Infinity` for singular or rank-deficient
 * matrices.
 *
 * @example
 * cond([[1,0],[0,2]])       // => 2
 * cond([[1,0],[0,2]], 1)    // => 2
 * cond([[1,2],[2,4]])       // => Infinity
 */
export const cond = mathTyped('cond', {
  Array: (A: number[][]) => matrixCond(A),
  'Array, number | string': (A: number[][], p: CondNorm) => matrixCond(A, p),
  'Array, Object': (A: number[][], opts: { p?: CondNorm }) => matrixCond(A, opts),
  DenseMatrix: (A: DenseMatrix) => matrixCond(asCondOrNormInput(A)),
  'DenseMatrix, number | string': (A: DenseMatrix, p: CondNorm) =>
    matrixCond(asCondOrNormInput(A), p),
  'DenseMatrix, Object': (A: DenseMatrix, opts: { p?: CondNorm }) =>
    matrixCond(asCondOrNormInput(A), opts),
});

/**
 * Compute the 2-norm of a matrix (largest singular value / spectral norm), vector (Euclidean
 * 2-norm), or scalar, preserving {@link Unit} dimensions on Unit vectors and matrices.
 *
 * @example
 * norm2([[3,0],[0,2]])  // => 3
 * norm2([3, 4])         // => 5
 */
export const norm2 = mathTyped('norm2', {
  Unit: (x: Unit) => {
    if (x.value === null || x.value === undefined) {
      throw new TypeError('norm2: cannot compute norm of a valueless unit');
    }
    return x.abs();
  },
  DenseMatrix: (A: DenseMatrix) => matrixNorm2(asCondOrNormInput(A)),
  Array: (A: unknown[]) => norm2Array(A),
});

/** Narrowing guard for core Unit instances. */
function isUnitObj(v: unknown): v is Unit {
  return isUnit(v);
}

/** Compute the 2-norm of a 1-D or 2-D Array, supporting plain numbers and compatible Units. */
function norm2Array(A: unknown[]): number | Unit {
  if (A.length === 0) return 0;
  const is2D = Array.isArray(A[0]);
  let baseUnit: Unit | null = null;
  let sawNumber = false;

  const extractLeaf = (el: unknown): number => {
    if (isUnitObj(el)) {
      if (sawNumber) throw new TypeError('norm2: cannot mix Unit and non-Unit entries');
      if (el.value === null || el.value === undefined) {
        throw new TypeError('norm2: cannot compute norm of a valueless unit');
      }
      if (baseUnit === null) {
        const copy = el.clone();
        copy.value = null;
        copy.clearExactSI();
        baseUnit = copy;
      } else if (!el.equalBase(baseUnit)) {
        throw new DimensionError(
          `norm2: incompatible units (${el.formatUnits()} vs ${baseUnit.formatUnits()})`
        );
      }
      return Number(el.toNumeric(baseUnit));
    }
    if (typeof el === 'number') {
      if (baseUnit !== null) throw new TypeError('norm2: cannot mix Unit and non-Unit entries');
      sawNumber = true;
      return el;
    }
    throw new TypeError('norm2: entries must be numbers or compatible Units');
  };

  let mag: number;
  if (is2D) {
    const rows = (A as unknown[][]).map((row) => {
      if (!Array.isArray(row)) throw new TypeError('norm2: ragged matrix rows are not supported');
      return row.map(extractLeaf);
    });
    mag = matrixNorm2(rows);
  } else {
    mag = coreNorm2(A.map(extractLeaf));
  }

  if (baseUnit === null || !Number.isFinite(mag)) return mag;
  const wrapped = new Unit(mag, baseUnit);
  if (wrapped.hasBase('NONE')) return Number(wrapped.value);
  return wrapped;
}

/**
 * Compute the Frobenius norm of a matrix — `sqrt(sum(A_ij²))`.
 *
 * @example
 * normFro([[1,0],[0,1]])  // => sqrt(2) ≈ 1.414
 */
export const normFro = mathTyped('normFro', {
  Array: (A: number[][]) => matrixNormFro(A),
});

/**
 * Compute a rank-k approximation of a matrix using truncated SVD.
 *
 * Returns the best rank-k approximation in the Frobenius-norm sense:
 * `A_k = U[:, :k] * diag(S[:k]) * V[:, :k]^T`.
 *
 * @example
 * lowRankApprox([[1,2],[3,4],[5,6]], 1)
 */
export const lowRankApprox = mathTyped('lowRankApprox', {
  'Array, number': (A: number[][], k: number) => matrixLowRankApprox(A, k),
});

/**
 * Return the singular values of a matrix in descending order.
 *
 * The result has length `min(m, n)` and all values are non-negative.
 *
 * @example
 * singularValues([[3,0],[0,2]])  // => [3, 2]
 */
export const singularValues = mathTyped('singularValues', {
  Array: (A: number[][]) => matrixSingularValues(A),
});
