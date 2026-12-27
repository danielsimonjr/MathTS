# matrix_set

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/matrix.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_set(data: Float64Array, cols: i32, row: i32, col: i32, value: f64): void
```

**See Also:** [`matrix_add`](../m-1/matrix_add.md) · [`matrix_add_inplace`](../m-1/matrix_add_inplace.md) · [`matrix_add_scalar`](../m-1/matrix_add_scalar.md) · [`matrix_add_scalar_inplace`](../m-1/matrix_add_scalar_inplace.md) · [`matrix_axpy`](../m-1/matrix_axpy.md) · [`matrix_copy`](../m-1/matrix_copy.md) · [`matrix_diag`](../m-1/matrix_diag.md) · [`matrix_div_elementwise`](../m-1/matrix_div_elementwise.md)
<!-- END GENERATED -->

Writes one element of a row-major matrix.

## Details

- `matrix_set(data, cols, row, col, value)` stores `value` at `data[row * cols + col]`.
- A non-positive `cols`, a negative index or a `col` at or above `cols` traps with the bounds check; the `data.length` bound is also checked.

## Examples

### Basic Examples

```ts
const m = new Float64Array([1, 2, 3, 4, 5, 6]);
matrix_set(m, 3, 0, 0, 9);
Array.from(m); // => [9, 2, 3, 4, 5, 6]
```

## See Also

[matrix_get](../m-1/matrix_get.md) reads the same slot, and [matrix_fill](../m-1/matrix_fill.md) fills a whole buffer.
