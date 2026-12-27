# matrix_div_elementwise

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/matrix.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_div_elementwise(a: Float64Array, b: Float64Array, result: Float64Array): void
```

**See Also:** [`matrix_add`](matrix_add.md) · [`matrix_add_inplace`](matrix_add_inplace.md) · [`matrix_add_scalar`](matrix_add_scalar.md) · [`matrix_add_scalar_inplace`](matrix_add_scalar_inplace.md) · [`matrix_axpy`](matrix_axpy.md) · [`matrix_copy`](matrix_copy.md) · [`matrix_diag`](matrix_diag.md) · [`matrix_fill`](matrix_fill.md)
<!-- END GENERATED -->

Divides two matrices, element-wise.

## Details

- `matrix_div_elementwise(a, b, result)` divides each flat slot, and the kernel truncates to the shortest of the three buffers.
- A zero divisor follows the IEEE rules of the parts; the kernel never traps on one.

## Examples

### Basic Examples

```ts
const r = new Float64Array(6);
matrix_div_elementwise(
  new Float64Array([1, 2, 3, 4, 5, 6]),
  new Float64Array([1, 2, 1, 2, 1, 2]),
  r
);
Array.from(r); // => [1, 1, 3, 2, 5, 3]
```

## See Also

[matrix_mul_elementwise](matrix_mul_elementwise.md) is the inverse step, and [matrix_scale](../m-2/matrix_scale.md) multiplies by one value.
