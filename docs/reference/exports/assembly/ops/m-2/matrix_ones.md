# matrix_ones

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/matrix.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_ones(rows: i32, cols: i32): Float64Array
```

**See Also:** [`matrix_add`](../m-1/matrix_add.md) · [`matrix_add_inplace`](../m-1/matrix_add_inplace.md) · [`matrix_add_scalar`](../m-1/matrix_add_scalar.md) · [`matrix_add_scalar_inplace`](../m-1/matrix_add_scalar_inplace.md) · [`matrix_axpy`](../m-1/matrix_axpy.md) · [`matrix_copy`](../m-1/matrix_copy.md) · [`matrix_diag`](../m-1/matrix_diag.md) · [`matrix_div_elementwise`](../m-1/matrix_div_elementwise.md)
<!-- END GENERATED -->

Creates a row-major buffer of ones.

## Details

- `matrix_ones(rows, cols)` returns a `Float64Array` of length `rows * cols` with every element `1`; one linear pass fills it.
- A negative dimension traps with the bounds check of the multiplication.

## Examples

### Basic Examples

```ts
Array.from(matrix_ones(2, 2)); // => [1, 1, 1, 1]
```

## See Also

[matrix_zeros](matrix_zeros.md) is the zero form, and [matrix_fill](../m-1/matrix_fill.md) fills with any value.
