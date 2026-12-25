# matrix_inverse

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/matrix-kernels/decomposition.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/matrix-kernels/decomposition.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_inverse(a: Float64Array, n: i32, result: Float64Array, work: Float64Array): i32
```

**See Also:** [`matrix_cholesky`](matrix_cholesky.md) · [`matrix_determinant`](matrix_determinant.md) · [`matrix_lu_decompose`](matrix_lu_decompose.md) · [`matrix_qr_decompose`](matrix_qr_decompose.md)
<!-- END GENERATED -->

Dense inverse through LU and column-wise back-substitution.

## Details

- `matrix_inverse(a, n, result, work)` factors the `n*n` row-major `a` in the scratch buffer `work` and solves `A*X = I` column by column, leaving `A⁻¹` in the `n*n` buffer `result`.
- Size `work` to `n*n + n` and the row permutation lives in its tail, so the call allocates nothing; with exactly `n*n` it falls back to an internal permutation buffer, which the stub runtime never frees.
- The call returns `0` on success and `-1` when the matrix is singular, with `result` left zeroed.

## Examples

### Basic Examples

```ts
const inv = new Float64Array(4);
matrix_inverse(new Float64Array([4, 7, 2, 6]), 2, inv, new Float64Array(6)); // => 0
Array.from(inv.map((x) => Math.round(x * 1e12) / 1e12)); // => [0.6, -0.7, -0.2, 0.4]
```

## See Also

[matrix_lu_decompose](matrix_lu_decompose.md) exposes the factorization, and [matrix_determinant](matrix_determinant.md) reads the same pivots.
