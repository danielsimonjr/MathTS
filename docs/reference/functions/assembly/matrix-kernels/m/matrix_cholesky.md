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
- Check the return code before reading `l_out`. A zero indicates success. A nonpositive diagonal remainder stops the factorization with `-1` and leaves the output incomplete.

## Examples

### Basic Examples

```ts
const A = new Float64Array([4, 12, -16, 12, 37, -43, -16, -43, 98]);
const out = new Float64Array(9);
matrix_cholesky(A, 3, out); // => 0
Array.from(out); // => [2, 0, 0, 6, 1, 0, -8, 5, 3]
```

### Possible Issues

Symmetry alone is insufficient. For this input the second diagonal remainder is `1 - 2² = -3`.

```ts
const A = Float64Array.of(1, 2, 2, 1);
matrix_cholesky(A, 2, new Float64Array(4)); // => -1
```

## See Also

[matrix_lu_decompose](matrix_lu_decompose.md) is the general-pivot form, and [matrix_inverse](matrix_inverse.md) solves the dense inverse.
