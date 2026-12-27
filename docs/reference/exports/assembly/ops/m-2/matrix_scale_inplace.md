# matrix_scale_inplace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/matrix.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_scale_inplace(data: Float64Array, scalar: f64): void
```

**See Also:** [`matrix_add`](../m-1/matrix_add.md) · [`matrix_add_inplace`](../m-1/matrix_add_inplace.md) · [`matrix_add_scalar`](../m-1/matrix_add_scalar.md) · [`matrix_add_scalar_inplace`](../m-1/matrix_add_scalar_inplace.md) · [`matrix_axpy`](../m-1/matrix_axpy.md) · [`matrix_copy`](../m-1/matrix_copy.md) · [`matrix_diag`](../m-1/matrix_diag.md) · [`matrix_div_elementwise`](../m-1/matrix_div_elementwise.md)
<!-- END GENERATED -->

Scales a matrix in place.

## Details

- `matrix_scale_inplace(data, scalar)` multiplies every flat slot by `scalar`.
- One pass touches no auxiliary buffer; [matrix_scale](matrix_scale.md) writes to a separate result instead.

## Examples

### Basic Examples

```ts
const m = new Float64Array([1, 2, 3]);
matrix_scale_inplace(m, 10);
Array.from(m); // => [10, 20, 30]
```

## See Also

[matrix_scale](matrix_scale.md) writes to a separate result, and [matrix_add_scalar_inplace](../m-1/matrix_add_scalar_inplace.md) shifts every slot instead.
