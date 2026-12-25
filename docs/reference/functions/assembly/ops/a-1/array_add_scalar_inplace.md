# array_add_scalar_inplace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/array.ts)

**Surfaces:** package root

**Usage**

```ts
array_add_scalar_inplace(a: Float64Array, scalar: f64): void
```

**See Also:** [`array_abs`](array_abs.md) · [`array_add`](array_add.md) · [`array_add_inplace`](array_add_inplace.md) · [`array_add_scalar`](array_add_scalar.md) · [`array_argmax`](array_argmax.md) · [`array_argmin`](array_argmin.md) · [`array_axpby`](array_axpby.md) · [`array_clamp_inplace`](array_clamp_inplace.md)
<!-- END GENERATED -->

Adds one value to every element, writing back into the array.

## Details

- `array_add_scalar_inplace(a, scalar)` stores `a[i] + scalar` in `a[i]`.
- One call takes no result buffer and no allocation, so a hot loop of uniform shifts uses it directly.

## Examples

### Basic Examples

```ts
const a = new Float64Array([1, 2]);
array_add_scalar_inplace(a, 100);
Array.from(a); // => [101, 102]
```

## See Also

[array_add_scalar](array_add_scalar.md) writes to a separate result, and [array_scale_inplace](../a-2/array_scale_inplace.md) scales in place.
