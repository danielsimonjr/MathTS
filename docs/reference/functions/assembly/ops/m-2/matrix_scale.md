# matrix_scale

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/matrix.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_scale(a: Float64Array, scalar: f64, result: Float64Array): void
```

**See Also:** [`matrix_add`](../m-1/matrix_add.md) · [`matrix_add_inplace`](../m-1/matrix_add_inplace.md) · [`matrix_add_scalar`](../m-1/matrix_add_scalar.md) · [`matrix_add_scalar_inplace`](../m-1/matrix_add_scalar_inplace.md) · [`matrix_axpy`](../m-1/matrix_axpy.md) · [`matrix_copy`](../m-1/matrix_copy.md) · [`matrix_diag`](../m-1/matrix_diag.md) · [`matrix_div_elementwise`](../m-1/matrix_div_elementwise.md)
<!-- END GENERATED -->

Scales a matrix by one value, written to `result`.

## Details

- `matrix_scale(a, scalar, result)` multiplies each flat slot by `scalar`; the kernel writes `min(a.length, result.length)` slots.
- The in-place variant [matrix_scale_inplace](matrix_scale_inplace.md) writes back into `a`.

## Examples

### Basic Examples

```ts
const r = new Float64Array(6);
matrix_scale(new Float64Array([1, 2, 3, 4, 5, 6]), 10, r);
Array.from(r); // => [10, 20, 30, 40, 50, 60]
```

## See Also

[matrix_scale_inplace](matrix_scale_inplace.md) scales in place, and [matrix_add_scalar](../m-1/matrix_add_scalar.md) shifts each slot instead.
