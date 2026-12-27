# array_stddev

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/array.ts)

**Surfaces:** package root

**Usage**

```ts
array_stddev(data: Float64Array): f64
```

**See Also:** [`array_abs`](../a-1/array_abs.md) · [`array_add`](../a-1/array_add.md) · [`array_add_inplace`](../a-1/array_add_inplace.md) · [`array_add_scalar`](../a-1/array_add_scalar.md) · [`array_add_scalar_inplace`](../a-1/array_add_scalar_inplace.md) · [`array_argmax`](../a-1/array_argmax.md) · [`array_argmin`](../a-1/array_argmin.md) · [`array_axpby`](../a-1/array_axpby.md)
<!-- END GENERATED -->

Population standard deviation of an array.

## Details

- `array_stddev(data)` computes the square root of `array_variance(data)`, the population variance over `n` (not `n - 1`).
- An empty array gives `NaN`, and a single-element array gives `0`.

## Examples

### Basic Examples

```ts
array_stddev(new Float64Array([1, 2, 3, 4])); // => 1.118033988749895
```

## See Also

[array_variance](array_variance.md) gives the unsquared spread, and [array_mean](../a-1/array_mean.md) gives the center.
