# matrix_is_diagonal

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/matrix.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_is_diagonal(data: Float64Array, rows: i32, cols: i32, tolerance: f64): bool
```

**See Also:** [`matrix_add`](matrix_add.md) · [`matrix_add_inplace`](matrix_add_inplace.md) · [`matrix_add_scalar`](matrix_add_scalar.md) · [`matrix_add_scalar_inplace`](matrix_add_scalar_inplace.md) · [`matrix_axpy`](matrix_axpy.md) · [`matrix_copy`](matrix_copy.md) · [`matrix_diag`](matrix_diag.md) · [`matrix_div_elementwise`](matrix_div_elementwise.md)
<!-- END GENERATED -->

Whether a matrix is diagonal within a tolerance.

## Details

- `matrix_is_diagonal(data, rows, cols, tolerance)` requires every off-diagonal slot `abs(a[i][j]) <= tolerance`; `i = j` slots are never checked.
- The buffer length is checked against `rows * cols` first, and a `tolerance` of `0` asks for an exact diagonal.

## Examples

### Basic Examples

```ts
matrix_is_diagonal(matrix_diag(new Float64Array([1, 2])), 2, 2, 0); // => true
matrix_is_diagonal(new Float64Array([1, 2, 3, 4, 5, 6]), 2, 3, 0); // => false
```

## See Also

[matrix_diag](matrix_diag.md) builds a diagonal matrix, and [matrix_is_symmetric](matrix_is_symmetric.md) tests the pair symmetry instead.
