# matrix_norm_frobenius

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/matrix.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_norm_frobenius(data: Float64Array): f64
```

**See Also:** [`matrix_add`](../m-1/matrix_add.md) · [`matrix_add_inplace`](../m-1/matrix_add_inplace.md) · [`matrix_add_scalar`](../m-1/matrix_add_scalar.md) · [`matrix_add_scalar_inplace`](../m-1/matrix_add_scalar_inplace.md) · [`matrix_axpy`](../m-1/matrix_axpy.md) · [`matrix_copy`](../m-1/matrix_copy.md) · [`matrix_diag`](../m-1/matrix_diag.md) · [`matrix_div_elementwise`](../m-1/matrix_div_elementwise.md)
<!-- END GENERATED -->

Frobenius norm of a row-major buffer.

## Details

- `matrix_norm_frobenius(data)` returns `sqrt(sum(val²))` over the flat slots; the shape does not enter, so the norm reads as the Euclidean norm of the flat vector.
- An empty buffer gives `0`.

## Examples

### Basic Examples

```ts
matrix_norm_frobenius(new Float64Array([1, 2, 3, 4, 5, 6])); // => 9.539392014169456
```

## See Also

[array_norm](../a-2/array_norm.md) is the same norm for a real array, and [matrix_trace](matrix_trace.md) sums the diagonal instead.
