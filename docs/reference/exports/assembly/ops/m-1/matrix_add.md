# matrix_add

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/matrix.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_add(a: Float64Array, b: Float64Array, result: Float64Array): void
```

**See Also:** [`matrix_add_inplace`](matrix_add_inplace.md) · [`matrix_add_scalar`](matrix_add_scalar.md) · [`matrix_add_scalar_inplace`](matrix_add_scalar_inplace.md) · [`matrix_axpy`](matrix_axpy.md) · [`matrix_copy`](matrix_copy.md) · [`matrix_diag`](matrix_diag.md) · [`matrix_div_elementwise`](matrix_div_elementwise.md) · [`matrix_fill`](matrix_fill.md)
<!-- END GENERATED -->

Adds two matrices, element-wise.

## Details

- `matrix_add(a, b, result)` adds each flat slot; the storage order makes the operation shape-independent, and the kernel truncates to the shortest of the three buffers.
- The truncated form follows the shared `f64Add` helper: no trap, no tail.

## Examples

### Basic Examples

```ts
const r = new Float64Array(6);
matrix_add(new Float64Array([1, 2, 3, 4, 5, 6]), new Float64Array([1, 2, 3, 4, 5, 6]), r);
Array.from(r); // => [2, 4, 6, 8, 10, 12]
```

## See Also

[matrix_sub](../m-2/matrix_sub.md) subtracts, and [matrix_add_inplace](matrix_add_inplace.md) writes back into the first buffer.
