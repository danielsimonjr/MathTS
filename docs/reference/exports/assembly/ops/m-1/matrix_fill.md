# matrix_fill

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/matrix.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_fill(rows: i32, cols: i32, value: f64): Float64Array
```

**See Also:** [`matrix_add`](matrix_add.md) · [`matrix_add_inplace`](matrix_add_inplace.md) · [`matrix_add_scalar`](matrix_add_scalar.md) · [`matrix_add_scalar_inplace`](matrix_add_scalar_inplace.md) · [`matrix_axpy`](matrix_axpy.md) · [`matrix_copy`](matrix_copy.md) · [`matrix_diag`](matrix_diag.md) · [`matrix_div_elementwise`](matrix_div_elementwise.md)
<!-- END GENERATED -->

Creates a row-major buffer filled with one value.

## Details

- `matrix_fill(rows, cols, value)` returns a `Float64Array` of length `rows * cols` with every element set to `value`.
- A negative dimension traps with the bounds check of the multiplication.

## Examples

### Basic Examples

```ts
Array.from(matrix_fill(2, 2, 7)); // => [7, 7, 7, 7]
```

## See Also

[matrix_zeros](../m-2/matrix_zeros.md) and [matrix_ones](../m-2/matrix_ones.md) are the two unit forms, and [matrix_identity](matrix_identity.md) is the square unit matrix.
