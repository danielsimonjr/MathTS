# array_norm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/array.ts)

**Surfaces:** package root

**Usage**

```ts
array_norm(data: Float64Array): f64
```

**See Also:** [`array_abs`](../a-1/array_abs.md) · [`array_add`](../a-1/array_add.md) · [`array_add_inplace`](../a-1/array_add_inplace.md) · [`array_add_scalar`](../a-1/array_add_scalar.md) · [`array_add_scalar_inplace`](../a-1/array_add_scalar_inplace.md) · [`array_argmax`](../a-1/array_argmax.md) · [`array_argmin`](../a-1/array_argmin.md) · [`array_axpby`](../a-1/array_axpby.md)
<!-- END GENERATED -->

Euclidean (L2) norm of an array.

## Details

- `array_norm(data)` computes `sqrt(sum(data[i] * data[i]))`.
- An empty array gives `0`, and the plain left-to-right sum keeps less accuracy than a compensated reduction on cancellation-heavy input.

## Examples

### Basic Examples

```ts
array_norm(new Float64Array([3, 4])); // => 5
```

## See Also

[array_norm_l1](array_norm_l1.md) and [array_norm_linf](array_norm_linf.md) give the other two norms, and [array_stddev](array_stddev.md) scales the same sum by the length.
