# matrix_add_scalar_inplace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/matrix.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_add_scalar_inplace(data: Float64Array, scalar: f64): void
```

**See Also:** [`matrix_add`](matrix_add.md) · [`matrix_add_inplace`](matrix_add_inplace.md) · [`matrix_add_scalar`](matrix_add_scalar.md) · [`matrix_axpy`](matrix_axpy.md) · [`matrix_copy`](matrix_copy.md) · [`matrix_diag`](matrix_diag.md) · [`matrix_div_elementwise`](matrix_div_elementwise.md) · [`matrix_fill`](matrix_fill.md)
<!-- END GENERATED -->

Shifts every element of a matrix in place.

## Details

- `matrix_add_scalar_inplace(data, scalar)` adds `scalar` to every flat slot.
- One pass touches no auxiliary buffer.

## Examples

### Basic Examples

```ts
const m = new Float64Array([1, 2, 3]);
matrix_add_scalar_inplace(m, 10);
Array.from(m); // => [11, 12, 13]
```

## See Also

[matrix_add_scalar](matrix_add_scalar.md) writes to a separate result, and [matrix_scale_inplace](../m-2/matrix_scale_inplace.md) scales every slot instead.
