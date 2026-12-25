# matrix_get_col

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/matrix.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_get_col(data: Float64Array, rows: i32, cols: i32, col: i32): Float64Array
```

**See Also:** [`matrix_add`](matrix_add.md) · [`matrix_add_inplace`](matrix_add_inplace.md) · [`matrix_add_scalar`](matrix_add_scalar.md) · [`matrix_add_scalar_inplace`](matrix_add_scalar_inplace.md) · [`matrix_axpy`](matrix_axpy.md) · [`matrix_copy`](matrix_copy.md) · [`matrix_diag`](matrix_diag.md) · [`matrix_div_elementwise`](matrix_div_elementwise.md)
<!-- END GENERATED -->

Extracts one column of a row-major matrix.

## Details

- `matrix_get_col(data, rows, cols, col)` returns a fresh `Float64Array` of length `rows` that copies `data[i * cols + col]` down the column.
- A negative `col` or a `col` at or above `cols` traps, and the buffer must hold `rows * cols` elements.

## Examples

### Basic Examples

```ts
Array.from(matrix_get_col(new Float64Array([1, 2, 3, 4, 5, 6]), 2, 3, 2)); // => [3, 6]
```

## See Also

[matrix_get_row](matrix_get_row.md) extracts a row instead, and [matrix_sum_cols](../m-2/matrix_sum_cols.md) reduces a column.
