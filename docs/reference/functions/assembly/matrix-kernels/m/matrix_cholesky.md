# matrix_cholesky

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/matrix-kernels/decomposition.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/matrix-kernels/decomposition.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_cholesky(a: Float64Array, n: i32, l_out: Float64Array): i32
```

**See Also:** [`matrix_determinant`](matrix_determinant.md) · [`matrix_inverse`](matrix_inverse.md) · [`matrix_lu_decompose`](matrix_lu_decompose.md) · [`matrix_qr_decompose`](matrix_qr_decompose.md)
<!-- END GENERATED -->

Cholesky decomposition of a symmetric positive-definite matrix: `A = L * Lᵀ`.

## Details

- `matrix_cholesky(a, n, l_out)` writes the lower-triangular factor into the `n*n` buffer `l_out`, zeroes its upper triangle, and reads `a` read-only and row-major.
- The right-looking variant of the file header returns `0` on success and `-1` when a diagonal step is non-positive, which is the non-positive-definite case.

## Examples

### Basic Examples

```ts
const L = new Float64Array([4, 12, -16, 12, 37, -43, -16, -43, 98]);
const out = new Float64Array(9);
matrix_cholesky(L, 3, out); // => 0
Array.from(out); // => [2, 0, 0, 6, 1, 0, -8, 5, 3]
```

## See Also

[matrix_lu_decompose](matrix_lu_decompose.md) is the general-pivot form, and [matrix_inverse](matrix_inverse.md) solves the dense inverse.
