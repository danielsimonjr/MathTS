# array_mean

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/array.ts)

**Surfaces:** package root

**Usage**

```ts
array_mean(data: Float64Array): f64
```

**See Also:** [`array_abs`](array_abs.md) · [`array_add`](array_add.md) · [`array_add_inplace`](array_add_inplace.md) · [`array_add_scalar`](array_add_scalar.md) · [`array_add_scalar_inplace`](array_add_scalar_inplace.md) · [`array_argmax`](array_argmax.md) · [`array_argmin`](array_argmin.md) · [`array_axpby`](array_axpby.md)
<!-- END GENERATED -->

Arithmetic mean of an array.

## Details

- `array_mean(data)` divides `array_sum(data)` by the length, so the accuracy follows the plain left-to-right sum.
- An empty array gives `NaN`.

## Examples

### Basic Examples

```ts
array_mean(new Float64Array([1, 2, 3, 4])); // => 2.5
```

## See Also

[array_sum](../a-2/array_sum.md) gives the numerator, and [array_variance](../a-2/array_variance.md) and [array_stddev](../a-2/array_stddev.md) measure the spread around it.
