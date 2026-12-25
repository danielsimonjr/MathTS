# matrix_is_symmetric

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/matrix.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_is_symmetric(data: Float64Array, rows: i32, cols: i32, tolerance: f64): bool
```

**See Also:** [`matrix_add`](matrix_add.md) · [`matrix_add_inplace`](matrix_add_inplace.md) · [`matrix_add_scalar`](matrix_add_scalar.md) · [`matrix_add_scalar_inplace`](matrix_add_scalar_inplace.md) · [`matrix_axpy`](matrix_axpy.md) · [`matrix_copy`](matrix_copy.md) · [`matrix_diag`](matrix_diag.md) · [`matrix_div_elementwise`](matrix_div_elementwise.md)
<!-- END GENERATED -->

Whether a matrix is symmetric within a tolerance.

## Details

- `matrix_is_symmetric(data, rows, cols, tolerance)` compares every off-diagonal pair once: `abs(a[i][j] - a[j][i])` must not exceed `tolerance`.
- A non-square shape returns `false` without reading the buffer, and the buffer length is checked against `rows * cols`.
- A `tolerance` of `0` asks for exact symmetry.

## Examples

### Basic Examples

```ts
matrix_is_symmetric(matrix_identity(2), 2, 2, 0); // => true
matrix_is_symmetric(new Float64Array([1, 2, 3, 4]), 2, 2, 0); // => false
```

## See Also

[matrix_is_diagonal](matrix_is_diagonal.md) and [matrix_is_identity](matrix_is_identity.md) test the other classic shapes, and [matrix_is_square](matrix_is_square.md) gates on the shape alone.
