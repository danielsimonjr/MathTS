# matrixSqrtm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/matrix-ops/matrix-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/matrix-ops/matrix-functions.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
matrixSqrtm(...args: unknown[]): DenseMatrix | SparseMatrix | number[][] | BridgeDenseMatrix | BridgeSparseMatrix
```

**See Also:** [`matrixExpm`](matrixExpm.md) · [`matrixLogm`](matrixLogm.md)
<!-- END GENERATED -->

The principal matrix square root `sqrtm(A)` of a square matrix.

## Details

- `matrixSqrtm(A)` picks the algorithm by shape: a symmetric positive-definite matrix takes the symmetric eigendecomposition path, and a general matrix takes the Björck-Hammarling Schur-based recurrence (Higham 2008, Algorithm 6.3), with a Newton iteration as the fallback for diagonalisable inputs.
- The principal root is the one whose eigenvalues have non-negative real parts. An eigenvalue with a negative real part in a 1×1 block has no real principal root and is reported.
- The result is a `DenseMatrix` for every accepted input: a `DenseMatrix`, a `SparseMatrix`, a nested array, or an object with a `toArray` method. A non-square input throws.
- `sqrtm(A) · sqrtm(A) = A` holds to near machine precision on the supported inputs.

## Options

- `opts.assumeSymmetric` — force the symmetric eigendecomposition path even when the matrix did not test symmetric (default: symmetry is detected).

## Examples

### Basic Examples

```ts
matrixSqrtm([
  [4, 0],
  [0, 9],
]); // => [[2, 0], [0, 3]]
```

## See Also

[`matrixLogm`](matrixLogm.md) and [`matrixExpm`](matrixExpm.md) are the sibling matrix functions of the same Schur machinery.
