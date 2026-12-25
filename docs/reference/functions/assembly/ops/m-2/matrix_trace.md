# matrix_trace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/matrix.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_trace(data: Float64Array, rows: i32, cols: i32): f64
```

**See Also:** [`matrix_add`](../m-1/matrix_add.md) · [`matrix_add_inplace`](../m-1/matrix_add_inplace.md) · [`matrix_add_scalar`](../m-1/matrix_add_scalar.md) · [`matrix_add_scalar_inplace`](../m-1/matrix_add_scalar_inplace.md) · [`matrix_axpy`](../m-1/matrix_axpy.md) · [`matrix_copy`](../m-1/matrix_copy.md) · [`matrix_diag`](../m-1/matrix_diag.md) · [`matrix_div_elementwise`](../m-1/matrix_div_elementwise.md)
<!-- END GENERATED -->

Trace (diagonal sum) of a row-major matrix.

## Details

- `matrix_trace(data, rows, cols)` adds `data[i * cols + i]` over `i` in `0 … min(rows, cols) - 1`.
- The kernel checks the buffer length against `rows * cols` first, and the trace of the identity matrix of order `n` is `n`.

## Examples

### Basic Examples

```ts
matrix_trace(matrix_identity(3), 3, 3); // => 3
```

## See Also

[matrix_get_diag](../m-1/matrix_get_diag.md) reads the diagonal instead, and [matrix_sum](matrix_sum.md) sums every element.
