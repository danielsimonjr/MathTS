# matrix_identity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/matrix.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_identity(n: i32): Float64Array
```

**See Also:** [`matrix_add`](matrix_add.md) · [`matrix_add_inplace`](matrix_add_inplace.md) · [`matrix_add_scalar`](matrix_add_scalar.md) · [`matrix_add_scalar_inplace`](matrix_add_scalar_inplace.md) · [`matrix_axpy`](matrix_axpy.md) · [`matrix_copy`](matrix_copy.md) · [`matrix_diag`](matrix_diag.md) · [`matrix_div_elementwise`](matrix_div_elementwise.md)
<!-- END GENERATED -->

Creates the `n` by `n` identity matrix.

## Details

- `matrix_identity(n)` returns a `Float64Array` of length `n * n` with `1` on the diagonal and `0` elsewhere, in row-major order.
- `matrix_is_identity` of [matrix_is_identity](matrix_is_identity.md) accepts the result of this builder at any tolerance.

## Examples

### Basic Examples

```ts
Array.from(matrix_identity(2)); // => [1, 0, 0, 1]
```

## See Also

[matrix_diag](matrix_diag.md) builds a diagonal matrix with arbitrary values, and [matrix_get_diag](matrix_get_diag.md) reads a diagonal back.
