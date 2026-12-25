# matrix_get

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/matrix.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_get(data: Float64Array, cols: i32, row: i32, col: i32): f64
```

**See Also:** [`matrix_add`](matrix_add.md) · [`matrix_add_inplace`](matrix_add_inplace.md) · [`matrix_add_scalar`](matrix_add_scalar.md) · [`matrix_add_scalar_inplace`](matrix_add_scalar_inplace.md) · [`matrix_axpy`](matrix_axpy.md) · [`matrix_copy`](matrix_copy.md) · [`matrix_diag`](matrix_diag.md) · [`matrix_div_elementwise`](matrix_div_elementwise.md)
<!-- END GENERATED -->

Reads one element of a row-major matrix.

## Details

- `matrix_get(data, cols, row, col)` returns `data[row * cols + col]`.
- A non-positive `cols`, a negative index or a `col` at or above `cols` traps with the bounds check; the `data.length` bound is also checked.

## Examples

### Basic Examples

```ts
matrix_get(new Float64Array([1, 2, 3, 4, 5, 6]), 3, 1, 2); // => 6
```

## See Also

[matrix_set](../m-2/matrix_set.md) writes the same slot, and [matrix_get_row](matrix_get_row.md) and [matrix_get_col](matrix_get_col.md) read whole lines.
