# matrix_transpose

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/matrix.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_transpose(a: Float64Array, rows: i32, cols: i32, result: Float64Array): void
```

**See Also:** [`matrix_add`](../m-1/matrix_add.md) · [`matrix_add_inplace`](../m-1/matrix_add_inplace.md) · [`matrix_add_scalar`](../m-1/matrix_add_scalar.md) · [`matrix_add_scalar_inplace`](../m-1/matrix_add_scalar_inplace.md) · [`matrix_axpy`](../m-1/matrix_axpy.md) · [`matrix_copy`](../m-1/matrix_copy.md) · [`matrix_diag`](../m-1/matrix_diag.md) · [`matrix_div_elementwise`](../m-1/matrix_div_elementwise.md)
<!-- END GENERATED -->

Transpose of a row-major buffer.

## Details

- `matrix_transpose(a, rows, cols, result)` writes `result[j * rows + i] = a[i * cols + j]`, so `result` needs `rows * cols` elements and holds the `cols × rows` shape.
- The kernel checks both buffer lengths against `rows * cols`, and no in-place transpose exists: callers supply a second buffer.

## Examples

### Basic Examples

```ts
const r = new Float64Array(6);
matrix_transpose(new Float64Array([1, 2, 3, 4, 5, 6]), 2, 3, r);
Array.from(r); // => [1, 4, 2, 5, 3, 6]
```

## See Also

[tensorTranspose](../n-v/tensorTranspose.md) transposes a rank-N tensor, and [matrix_get_col](../m-1/matrix_get_col.md) reads one transposed column.
