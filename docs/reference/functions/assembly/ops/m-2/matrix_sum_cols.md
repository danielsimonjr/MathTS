# matrix_sum_cols

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/matrix.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_sum_cols(data: Float64Array, rows: i32, cols: i32, result: Float64Array): void
```

**See Also:** [`matrix_add`](../m-1/matrix_add.md) · [`matrix_add_inplace`](../m-1/matrix_add_inplace.md) · [`matrix_add_scalar`](../m-1/matrix_add_scalar.md) · [`matrix_add_scalar_inplace`](../m-1/matrix_add_scalar_inplace.md) · [`matrix_axpy`](../m-1/matrix_axpy.md) · [`matrix_copy`](../m-1/matrix_copy.md) · [`matrix_diag`](../m-1/matrix_diag.md) · [`matrix_div_elementwise`](../m-1/matrix_div_elementwise.md)
<!-- END GENERATED -->

Column sums of a row-major matrix.

## Details

- `matrix_sum_cols(data, rows, cols, result)` stores the sum of column `j` in `result[j]`, reading down the rows; the buffers need `rows * cols` and `cols` elements.
- The kernel zeroes `result` first, so a reused buffer needs no clearing.

## Examples

### Basic Examples

```ts
const r = new Float64Array(3);
matrix_sum_cols(new Float64Array([1, 2, 3, 4, 5, 6]), 2, 3, r);
Array.from(r); // => [5, 7, 9]
```

## See Also

[matrix_sum_rows](matrix_sum_rows.md) sums the other direction, and [vector_matrix_multiply](../n-v/vector_matrix_multiply.md) weights the columns instead.
