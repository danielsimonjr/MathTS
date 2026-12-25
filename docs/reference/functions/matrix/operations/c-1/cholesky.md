# cholesky

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/triangular/cholesky.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/triangular/cholesky.ts)

**Surfaces:** package root

**Usage**

```ts
cholesky(A: DecompositionMatrixInput, options?: 'lower' | { lower?: true; upper?: false; checkFinite?: boolean; }): CholeskyResult
cholesky(A: DecompositionMatrixInput, options: 'upper' | { upper: true; lower?: false; checkFinite?: boolean; } | { lower: false; upper?: true; checkFinite?: boolean; }): CholeskyUpperResult
cholesky(A: DecompositionMatrixInput, options?: CholeskyModeOption): CholeskyResult | CholeskyUpperResult
```

<!-- END GENERATED -->

The Cholesky factorization `A = L · Lᵀ` of a symmetric positive-definite matrix.

## Details

- `cholesky(A)` returns `{ L }`: the lower-triangular factor with `L · Lᵀ = A`. Return `DenseMatrix` factors in every accepted input shape.
- `cholesky(A, 'upper')` returns `{ U }` with `Uᵀ · U = A`; `{ lower: true, upper: true }` returns `{ L, U }`.
- `A` may be a `DenseMatrix`, a `SparseMatrix`, a nested array, a square `Float64Array` or a `{ data, rows, cols }` descriptor.
- The factorization throws a `NumericError` when `A` is not positive definite or is not square.

## Options

- `'lower'` (default) — compute the lower factor `L`.
- `'upper'` or `{ upper: true }` — compute the upper factor `U`.
- `{ lower: true, upper: true }` — compute both factors in one pass.
- `{ checkFinite: true }` — throw a `RangeError` on a `NaN` or `±Infinity` entry before factoring.

## Examples

### Basic Examples

```ts
cholesky([
  [25, 15],
  [15, 18],
]).L; // => [[5, 0], [3, 3]]
cholesky(
  [
    [25, 15],
    [15, 18],
  ],
  'upper'
).U; // => [[5, 3], [0, 3]]
```

## See Also

[`chol`](chol.md) returns one triangle, and [`choleskyBanded`](choleskyBanded.md) factors a banded matrix.
