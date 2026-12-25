# matrix_diag

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/matrix.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_diag(values: Float64Array): Float64Array
```

**See Also:** [`matrix_add`](matrix_add.md) · [`matrix_add_inplace`](matrix_add_inplace.md) · [`matrix_add_scalar`](matrix_add_scalar.md) · [`matrix_add_scalar_inplace`](matrix_add_scalar_inplace.md) · [`matrix_axpy`](matrix_axpy.md) · [`matrix_copy`](matrix_copy.md) · [`matrix_div_elementwise`](matrix_div_elementwise.md) · [`matrix_fill`](matrix_fill.md)
<!-- END GENERATED -->

Creates a square diagonal matrix from one vector.

## Details

- `matrix_diag(values)` returns an `n` by `n` row-major buffer with `values[i]` at `(i, i)` and zero elsewhere, with `n = values.length`.
- The diagonal form is triangular work for kernels like `matrix_cholesky` of the `matrix-kernels` category, which accept it directly.

## Examples

### Basic Examples

```ts
Array.from(matrix_diag(new Float64Array([4, 5, 6]))); // => [4, 0, 0, 0, 5, 0, 0, 0, 6]
```

## See Also

[matrix_identity](matrix_identity.md) is the unit form, and [matrix_get_diag](matrix_get_diag.md) extracts a diagonal.
