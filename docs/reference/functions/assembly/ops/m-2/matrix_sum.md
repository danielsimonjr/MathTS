# matrix_sum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/matrix.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_sum(data: Float64Array): f64
```

**See Also:** [`matrix_add`](../m-1/matrix_add.md) · [`matrix_add_inplace`](../m-1/matrix_add_inplace.md) · [`matrix_add_scalar`](../m-1/matrix_add_scalar.md) · [`matrix_add_scalar_inplace`](../m-1/matrix_add_scalar_inplace.md) · [`matrix_axpy`](../m-1/matrix_axpy.md) · [`matrix_copy`](../m-1/matrix_copy.md) · [`matrix_diag`](../m-1/matrix_diag.md) · [`matrix_div_elementwise`](../m-1/matrix_div_elementwise.md)
<!-- END GENERATED -->

Sum of every element.

## Details

- `matrix_sum(data)` adds the flat slots left to right, and an empty buffer gives `0`.
- The flat order makes the reduction shape-independent.

## Examples

### Basic Examples

```ts
matrix_sum(new Float64Array([1, 2, 3, 4, 5, 6])); // => 21
```

## See Also

[matrix_mean](../m-1/matrix_mean.md) divides it by the count, and [matrix_sum_rows](matrix_sum_rows.md) and [matrix_sum_cols](matrix_sum_cols.md) reduce one direction.
