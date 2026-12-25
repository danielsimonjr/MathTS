# matrix_sub

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/matrix.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_sub(a: Float64Array, b: Float64Array, result: Float64Array): void
```

**See Also:** [`matrix_add`](../m-1/matrix_add.md) · [`matrix_add_inplace`](../m-1/matrix_add_inplace.md) · [`matrix_add_scalar`](../m-1/matrix_add_scalar.md) · [`matrix_add_scalar_inplace`](../m-1/matrix_add_scalar_inplace.md) · [`matrix_axpy`](../m-1/matrix_axpy.md) · [`matrix_copy`](../m-1/matrix_copy.md) · [`matrix_diag`](../m-1/matrix_diag.md) · [`matrix_div_elementwise`](../m-1/matrix_div_elementwise.md)
<!-- END GENERATED -->

Subtracts two matrices, element-wise.

## Details

- `matrix_sub(a, b, result)` subtracts each flat slot, and the kernel truncates to the shortest of the three buffers.
- The truncated form follows the shared `f64Sub` helper: no trap, no tail.

## Examples

### Basic Examples

```ts
const r = new Float64Array(6);
matrix_sub(new Float64Array([1, 2, 3, 4, 5, 6]), new Float64Array([1, 2, 3, 4, 5, 6]), r);
Array.from(r); // => [0, 0, 0, 0, 0, 0]
```

## See Also

[matrix_add](../m-1/matrix_add.md) is the inverse step, and [matrix_neg](matrix_neg.md) flips one buffer.
