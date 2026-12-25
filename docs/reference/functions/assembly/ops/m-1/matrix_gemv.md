# matrix_gemv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/matrix.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_gemv(alpha: f64, a: Float64Array, m: i32, n: i32, x: Float64Array, beta: f64, y: Float64Array): void
```

**See Also:** [`matrix_add`](matrix_add.md) · [`matrix_add_inplace`](matrix_add_inplace.md) · [`matrix_add_scalar`](matrix_add_scalar.md) · [`matrix_add_scalar_inplace`](matrix_add_scalar_inplace.md) · [`matrix_axpy`](matrix_axpy.md) · [`matrix_copy`](matrix_copy.md) · [`matrix_diag`](matrix_diag.md) · [`matrix_div_elementwise`](matrix_div_elementwise.md)
<!-- END GENERATED -->

General matrix-vector multiply: `y = alpha*A*x + beta*y`.

## Details

- `matrix_gemv(alpha, a, m, n, x, beta, y)` computes the row dot product of each of the `m` rows with `x`, scales by `alpha`, and adds the scaled old `y[i]`.
- The buffers need `m * n`, `n` and `m` elements, and mismatches trap with the bounds check.

## Examples

### Basic Examples

```ts
const y = new Float64Array(2);
matrix_gemv(2, new Float64Array([1, 2, 3, 4]), 2, 2, new Float64Array([1, 1]), 1, y);
Array.from(y); // => [6, 14]
```

## See Also

[matrix_vector_multiply](../m-2/matrix_vector_multiply.md) is the unscaled product, and [matrix_gemm](matrix_gemm.md) is the matrix-matrix form.
