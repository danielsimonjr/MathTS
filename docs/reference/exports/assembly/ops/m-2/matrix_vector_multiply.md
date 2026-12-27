# matrix_vector_multiply

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/matrix.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_vector_multiply(a: Float64Array, rows: i32, cols: i32, x: Float64Array, result: Float64Array): void
```

**See Also:** [`matrix_add`](../m-1/matrix_add.md) · [`matrix_add_inplace`](../m-1/matrix_add_inplace.md) · [`matrix_add_scalar`](../m-1/matrix_add_scalar.md) · [`matrix_add_scalar_inplace`](../m-1/matrix_add_scalar_inplace.md) · [`matrix_axpy`](../m-1/matrix_axpy.md) · [`matrix_copy`](../m-1/matrix_copy.md) · [`matrix_diag`](../m-1/matrix_diag.md) · [`matrix_div_elementwise`](../m-1/matrix_div_elementwise.md)
<!-- END GENERATED -->

Matrix-vector product: `y = A * x`.

## Details

- `matrix_vector_multiply(a, rows, cols, x, result)` stores the row dot product of each of the `rows` rows with `x` in `result[i]`; the buffers need `rows * cols`, `cols` and `rows` elements.
- [matrix_gemv](../m-1/matrix_gemv.md) adds the alpha and beta scales of BLAS.

## Examples

### Basic Examples

```ts
const y = new Float64Array(2);
matrix_vector_multiply(new Float64Array([1, 2, 3, 4, 5, 6]), 2, 3, new Float64Array([1, 1, 1]), y);
Array.from(y); // => [6, 15]
```

## See Also

[vector_matrix_multiply](../n-v/vector_matrix_multiply.md) multiplies from the left, and [matrix_gemv](../m-1/matrix_gemv.md) is the scaled BLAS form.
