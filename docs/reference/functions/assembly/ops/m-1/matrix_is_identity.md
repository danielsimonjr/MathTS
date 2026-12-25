# matrix_is_identity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/matrix.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_is_identity(data: Float64Array, rows: i32, cols: i32, tolerance: f64): bool
```

**See Also:** [`matrix_add`](matrix_add.md) · [`matrix_add_inplace`](matrix_add_inplace.md) · [`matrix_add_scalar`](matrix_add_scalar.md) · [`matrix_add_scalar_inplace`](matrix_add_scalar_inplace.md) · [`matrix_axpy`](matrix_axpy.md) · [`matrix_copy`](matrix_copy.md) · [`matrix_diag`](matrix_diag.md) · [`matrix_div_elementwise`](matrix_div_elementwise.md)
<!-- END GENERATED -->

Whether a matrix equals the identity within a tolerance.

## Details

- `matrix_is_identity(data, rows, cols, tolerance)` requires diagonal slots at `1 ± tolerance` and off-diagonal slots inside `tolerance` of zero.
- A non-square shape returns `false` without reading the buffer, and the buffer length is checked against `rows * cols`.

## Examples

### Basic Examples

```ts
matrix_is_identity(matrix_identity(2), 2, 2, 0); // => true
```

```ts
matrix_is_identity(new Float64Array([1, 1, 1, 1]), 2, 2, 0); // => false
```

## See Also

[matrix_identity](matrix_identity.md) builds the exact identity, and [matrix_is_symmetric](matrix_is_symmetric.md) tests a weaker property.
