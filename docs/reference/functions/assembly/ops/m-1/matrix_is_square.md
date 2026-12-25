# matrix_is_square

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/matrix.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_is_square(rows: i32, cols: i32): bool
```

**See Also:** [`matrix_add`](matrix_add.md) · [`matrix_add_inplace`](matrix_add_inplace.md) · [`matrix_add_scalar`](matrix_add_scalar.md) · [`matrix_add_scalar_inplace`](matrix_add_scalar_inplace.md) · [`matrix_axpy`](matrix_axpy.md) · [`matrix_copy`](matrix_copy.md) · [`matrix_diag`](matrix_diag.md) · [`matrix_div_elementwise`](matrix_div_elementwise.md)
<!-- END GENERATED -->

Whether the dimensions describe a square matrix.

## Details

- `matrix_is_square(rows, cols)` compares the two dimension arguments; it reads no buffer.
- Use it to gate the square-matrix kernels, such as the `matrix-kernels` decompositions.

## Examples

### Basic Examples

```ts
matrix_is_square(2, 2); // => true
matrix_is_square(2, 3); // => false
```

## See Also

[matrix_is_symmetric](matrix_is_symmetric.md) and [matrix_is_identity](matrix_is_identity.md) test the contents of a square buffer.
