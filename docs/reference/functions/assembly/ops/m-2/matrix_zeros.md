# matrix_zeros

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/matrix.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_zeros(rows: i32, cols: i32): Float64Array
```

**See Also:** [`matrix_add`](../m-1/matrix_add.md) · [`matrix_add_inplace`](../m-1/matrix_add_inplace.md) · [`matrix_add_scalar`](../m-1/matrix_add_scalar.md) · [`matrix_add_scalar_inplace`](../m-1/matrix_add_scalar_inplace.md) · [`matrix_axpy`](../m-1/matrix_axpy.md) · [`matrix_copy`](../m-1/matrix_copy.md) · [`matrix_diag`](../m-1/matrix_diag.md) · [`matrix_div_elementwise`](../m-1/matrix_div_elementwise.md)
<!-- END GENERATED -->

Creates a row-major zero matrix buffer.

## Details

- `matrix_zeros(rows, cols)` returns a `Float64Array` of length `rows * cols`, the flat row-major storage every matrix kernel of this package reads: element `(i, j)` sits at `i * cols + j`.
- A negative dimension traps with the bounds check of the multiplication.

## Examples

### Basic Examples

```ts
Array.from(matrix_zeros(2, 3)); // => [0, 0, 0, 0, 0, 0]
```

## See Also

[matrix_ones](matrix_ones.md) and [matrix_fill](../m-1/matrix_fill.md) fill the same shape, and [matrix_identity](../m-1/matrix_identity.md) builds the square unit matrix.
