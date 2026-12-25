# matrix_get_diag

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/matrix.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_get_diag(data: Float64Array, rows: i32, cols: i32): Float64Array
```

**See Also:** [`matrix_add`](matrix_add.md) · [`matrix_add_inplace`](matrix_add_inplace.md) · [`matrix_add_scalar`](matrix_add_scalar.md) · [`matrix_add_scalar_inplace`](matrix_add_scalar_inplace.md) · [`matrix_axpy`](matrix_axpy.md) · [`matrix_copy`](matrix_copy.md) · [`matrix_diag`](matrix_diag.md) · [`matrix_div_elementwise`](matrix_div_elementwise.md)
<!-- END GENERATED -->

Extracts the diagonal of a row-major matrix.

## Details

- `matrix_get_diag(data, rows, cols)` returns a fresh `Float64Array` of length `min(rows, cols)` that copies `data[i * cols + i]`.
- The buffer must hold `rows * cols` elements, and a rectangular shape keeps the leading diagonal.

## Examples

### Basic Examples

```ts
Array.from(matrix_get_diag(new Float64Array([1, 2, 3, 4, 5, 6]), 2, 3)); // => [1, 5]
```

## See Also

[matrix_diag](matrix_diag.md) builds a diagonal matrix, and [matrix_trace](../m-2/matrix_trace.md) sums this diagonal.
