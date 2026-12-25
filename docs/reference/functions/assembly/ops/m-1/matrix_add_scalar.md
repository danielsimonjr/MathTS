# matrix_add_scalar

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/matrix.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_add_scalar(a: Float64Array, scalar: f64, result: Float64Array): void
```

**See Also:** [`matrix_add`](matrix_add.md) · [`matrix_add_inplace`](matrix_add_inplace.md) · [`matrix_add_scalar_inplace`](matrix_add_scalar_inplace.md) · [`matrix_axpy`](matrix_axpy.md) · [`matrix_copy`](matrix_copy.md) · [`matrix_diag`](matrix_diag.md) · [`matrix_div_elementwise`](matrix_div_elementwise.md) · [`matrix_fill`](matrix_fill.md)
<!-- END GENERATED -->

Adds one value to every element, written to `result`.

## Details

- `matrix_add_scalar(a, scalar, result)` adds `scalar` to each flat slot; the kernel writes `min(a.length, result.length)` slots.
- The in-place variant [matrix_add_scalar_inplace](matrix_add_scalar_inplace.md) writes back into `a`.

## Examples

### Basic Examples

```ts
const r = new Float64Array(6);
matrix_add_scalar(new Float64Array([1, 2, 3, 4, 5, 6]), 10, r);
Array.from(r); // => [11, 12, 13, 14, 15, 16]
```

## See Also

[matrix_add_scalar_inplace](matrix_add_scalar_inplace.md) shifts in place, and [matrix_scale](../m-2/matrix_scale.md) multiplies each slot instead.
