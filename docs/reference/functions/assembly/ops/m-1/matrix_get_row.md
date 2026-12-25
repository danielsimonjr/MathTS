# matrix_get_row

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/matrix.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_get_row(data: Float64Array, cols: i32, row: i32): Float64Array
```

**See Also:** [`matrix_add`](matrix_add.md) · [`matrix_add_inplace`](matrix_add_inplace.md) · [`matrix_add_scalar`](matrix_add_scalar.md) · [`matrix_add_scalar_inplace`](matrix_add_scalar_inplace.md) · [`matrix_axpy`](matrix_axpy.md) · [`matrix_copy`](matrix_copy.md) · [`matrix_diag`](matrix_diag.md) · [`matrix_div_elementwise`](matrix_div_elementwise.md)
<!-- END GENERATED -->

Extracts one row of a row-major matrix.

## Details

- `matrix_get_row(data, cols, row)` returns a fresh `Float64Array` of length `cols` that copies `data[row * cols + 0...cols-1]`.
- A negative `row` or `cols` traps, and the row must fit in `data`.

## Examples

### Basic Examples

```ts
Array.from(matrix_get_row(new Float64Array([1, 2, 3, 4, 5, 6]), 3, 1)); // => [4, 5, 6]
```

## See Also

[matrix_get_col](matrix_get_col.md) extracts a column instead, and [matrix_get_diag](matrix_get_diag.md) the diagonal.
