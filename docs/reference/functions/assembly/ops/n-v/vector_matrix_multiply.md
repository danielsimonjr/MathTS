# vector_matrix_multiply

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/matrix.ts)

**Surfaces:** package root

**Usage**

```ts
vector_matrix_multiply(x: Float64Array, a: Float64Array, rows: i32, cols: i32, result: Float64Array): void
```

**See Also:** [`matrix_add`](../m-1/matrix_add.md) · [`matrix_add_inplace`](../m-1/matrix_add_inplace.md) · [`matrix_add_scalar`](../m-1/matrix_add_scalar.md) · [`matrix_add_scalar_inplace`](../m-1/matrix_add_scalar_inplace.md) · [`matrix_axpy`](../m-1/matrix_axpy.md) · [`matrix_copy`](../m-1/matrix_copy.md) · [`matrix_diag`](../m-1/matrix_diag.md) · [`matrix_div_elementwise`](../m-1/matrix_div_elementwise.md)
<!-- END GENERATED -->

Vector-matrix product: `y = xᵀ * A`.

## Details

- `vector_matrix_multiply(x, a, rows, cols, result)` computes the running column sums weighted by `x`, so `result[j] = sum(x[i] * a[i, j])`; the buffers need `rows`, `rows * cols` and `cols` elements.
- The kernel zeroes `result` first, so a reused buffer needs no clearing.

## Examples

### Basic Examples

```ts
const y = new Float64Array(3);
vector_matrix_multiply(new Float64Array([1, 1]), new Float64Array([1, 2, 3, 4, 5, 6]), 2, 3, y);
Array.from(y); // => [5, 7, 9]
```

## See Also

[matrix_vector_multiply](../m-2/matrix_vector_multiply.md) multiplies from the right, and [matrix_transpose](../m-2/matrix_transpose.md) turns one form into the other.
