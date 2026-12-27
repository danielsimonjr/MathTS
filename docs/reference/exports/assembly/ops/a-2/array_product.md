# array_product

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/array.ts)

**Surfaces:** package root

**Usage**

```ts
array_product(data: Float64Array): f64
```

**See Also:** [`array_abs`](../a-1/array_abs.md) · [`array_add`](../a-1/array_add.md) · [`array_add_inplace`](../a-1/array_add_inplace.md) · [`array_add_scalar`](../a-1/array_add_scalar.md) · [`array_add_scalar_inplace`](../a-1/array_add_scalar_inplace.md) · [`array_argmax`](../a-1/array_argmax.md) · [`array_argmin`](../a-1/array_argmin.md) · [`array_axpby`](../a-1/array_axpby.md)
<!-- END GENERATED -->

Product of every element.

## Details

- `array_product(data)` multiplies the elements left to right in index order.
- An empty array gives `1`, and a `NaN` or `Infinity` element propagates into the result.

## Examples

### Basic Examples

```ts
array_product(new Float64Array([2, 3])); // => 6
```

## See Also

[array_sum](array_sum.md) adds the elements, and [array_dot](../a-1/array_dot.md) multiplies two arrays pairwise.
