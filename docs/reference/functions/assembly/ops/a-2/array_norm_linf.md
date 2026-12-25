# array_norm_linf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/array.ts)

**Surfaces:** package root

**Usage**

```ts
array_norm_linf(data: Float64Array): f64
```

**See Also:** [`array_abs`](../a-1/array_abs.md) · [`array_add`](../a-1/array_add.md) · [`array_add_inplace`](../a-1/array_add_inplace.md) · [`array_add_scalar`](../a-1/array_add_scalar.md) · [`array_add_scalar_inplace`](../a-1/array_add_scalar_inplace.md) · [`array_argmax`](../a-1/array_argmax.md) · [`array_argmin`](../a-1/array_argmin.md) · [`array_axpby`](../a-1/array_axpby.md)
<!-- END GENERATED -->

L-infinity (maximum absolute) norm of an array.

## Details

- `array_norm_linf(data)` returns the largest `abs(data[i])` over the elements.
- An empty array gives `0`.

## Examples

### Basic Examples

```ts
array_norm_linf(new Float64Array([-3, 4])); // => 4
```

## See Also

[array_norm](array_norm.md) and [array_norm_l1](array_norm_l1.md) give the L2 and L1 norms.
