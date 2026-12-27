# matrix_mean

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/matrix.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_mean(data: Float64Array): f64
```

**See Also:** [`matrix_add`](matrix_add.md) · [`matrix_add_inplace`](matrix_add_inplace.md) · [`matrix_add_scalar`](matrix_add_scalar.md) · [`matrix_add_scalar_inplace`](matrix_add_scalar_inplace.md) · [`matrix_axpy`](matrix_axpy.md) · [`matrix_copy`](matrix_copy.md) · [`matrix_diag`](matrix_diag.md) · [`matrix_div_elementwise`](matrix_div_elementwise.md)
<!-- END GENERATED -->

Mean of every element.

## Details

- `matrix_mean(data)` divides `matrix_sum(data)` by the flat length, and an empty buffer gives `NaN`.

## Examples

### Basic Examples

```ts
matrix_mean(new Float64Array([1, 2, 3, 4, 5, 6])); // => 3.5
```

### Possible Issues

A single empty buffer represents zero observations. Check the returned value before using it to center a matrix.

```ts
Number.isNaN(matrix_mean(new Float64Array(0))); // => true
```

## See Also

[matrix_sum](../m-2/matrix_sum.md) gives the numerator, and [matrix_norm_frobenius](../m-2/matrix_norm_frobenius.md) measures the scale.
