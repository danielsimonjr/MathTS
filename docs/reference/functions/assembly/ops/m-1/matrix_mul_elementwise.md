# matrix_mul_elementwise

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/matrix.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_mul_elementwise(a: Float64Array, b: Float64Array, result: Float64Array): void
```

**See Also:** [`matrix_add`](matrix_add.md) · [`matrix_add_inplace`](matrix_add_inplace.md) · [`matrix_add_scalar`](matrix_add_scalar.md) · [`matrix_add_scalar_inplace`](matrix_add_scalar_inplace.md) · [`matrix_axpy`](matrix_axpy.md) · [`matrix_copy`](matrix_copy.md) · [`matrix_diag`](matrix_diag.md) · [`matrix_div_elementwise`](matrix_div_elementwise.md)
<!-- END GENERATED -->

Hadamard product of two matrices, element-wise.

## Details

- `matrix_mul_elementwise(a, b, result)` multiplies each flat slot, and the kernel truncates to the shortest of the three buffers.
- The flat order makes the operation shape-independent; [matrix_multiply](matrix_multiply.md) is the matrix product instead.

## Examples

### Basic Examples

```ts
const r = new Float64Array(6);
matrix_mul_elementwise(
  new Float64Array([1, 2, 3, 4, 5, 6]),
  new Float64Array([2, 2, 2, 2, 2, 2]),
  r
);
Array.from(r); // => [2, 4, 6, 8, 10, 12]
```

## See Also

[matrix_div_elementwise](matrix_div_elementwise.md) divides, and [matrix_multiply](matrix_multiply.md) is the matrix product.
