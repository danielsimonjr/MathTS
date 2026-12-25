# array_sum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/array.ts)

**Surfaces:** package root

**Usage**

```ts
array_sum(data: Float64Array): f64
```

**See Also:** [`array_abs`](../a-1/array_abs.md) · [`array_add`](../a-1/array_add.md) · [`array_add_inplace`](../a-1/array_add_inplace.md) · [`array_add_scalar`](../a-1/array_add_scalar.md) · [`array_add_scalar_inplace`](../a-1/array_add_scalar_inplace.md) · [`array_argmax`](../a-1/array_argmax.md) · [`array_argmin`](../a-1/array_argmin.md) · [`array_axpby`](../a-1/array_axpby.md)
<!-- END GENERATED -->

Sum of every element.

## Details

- `array_sum(data)` adds the elements left to right in index order.
- An empty array gives `0`, and `Infinity` and `NaN` propagate into the result.

## Examples

### Basic Examples

```ts
array_sum(new Float64Array([1, 2, 3])); // => 6
```

## See Also

[array_mean](../a-1/array_mean.md) divides it by the length, and [array_product](array_product.md) multiplies the elements.
