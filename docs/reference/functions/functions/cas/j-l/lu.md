# lu

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-matrix/symbolic-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-matrix/symbolic-matrix.ts)

**Surfaces:** functions export

**Usage**

```ts
lu(A: readonly (readonly number[])[] | DenseMatrix): ReturnType<typeof matrixLu>
lu(A: SymMatrixInput): SymbolicLuResult
lu(A: readonly (readonly number[])[] | DenseMatrix | SymMatrixInput): ReturnType<typeof matrixLu> | SymbolicLuResult
```

**See Also:** [`adjoint`](../a-1/adjoint.md) · [`colspace`](../c-1/colspace.md) · [`jordan`](jordan.md) · [`logm`](logm.md) · [`symChol`](../s-2/symChol.md) · [`symColspace`](../s-2/symColspace.md) · [`symCond`](../s-2/symCond.md) · [`symCtranspose`](../s-2/symCtranspose.md)
<!-- END GENERATED -->

The LU factorization `P · A = L · U` of a square matrix with partial pivoting.

## Details

- `lu(A)` returns `{ L, U, P }`: `L` is unit lower-triangular (`L[i][i] = 1`), `U` is upper-triangular, and `P[i]` is the original row moved to position `i`, so `P · A = L · U`.
- The factors are `DenseMatrix` values; `P` is a plain `number[]` permutation.
- The Doolittle elimination pivots on the largest remaining entry in each column. `A` may be a `DenseMatrix`, a `SparseMatrix`, a nested array, a square `Float64Array` or a `{ data, rows, cols }` descriptor.
- For `n >= 256` with the WASM multiply backend active, a right-looking blocked variant runs the trailing updates through the synchronous WASM SIMD GEMM.
- A zero pivot throws a `NumericError` for a singular matrix, and a non-square input throws.

## Examples

### Basic Examples

```ts
lu([
  [1, 2],
  [3, 4],
]).U.toArray(); // => [[3, 4], [0, 0.6666666666666667]]
lu([
  [1, 2],
  [3, 4],
]).L.toArray(); // => [[1, 0], [0.3333333333333333, 1]]
lu([
  [1, 2],
  [3, 4],
]).P; // => [1, 0]
```

## See Also

[`luSolve`](../../../matrix/operations/l/luSolve.md) solves against these factors, and [`condest`](../../../matrix/operations/c-2/condest.md) reuses them for its condition estimate.
