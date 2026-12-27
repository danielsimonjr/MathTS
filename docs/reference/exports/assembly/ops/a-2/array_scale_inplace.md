# array_scale_inplace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/array.ts)

**Surfaces:** package root

**Usage**

```ts
array_scale_inplace(a: Float64Array, scalar: f64): void
```

**See Also:** [`array_abs`](../a-1/array_abs.md) · [`array_add`](../a-1/array_add.md) · [`array_add_inplace`](../a-1/array_add_inplace.md) · [`array_add_scalar`](../a-1/array_add_scalar.md) · [`array_add_scalar_inplace`](../a-1/array_add_scalar_inplace.md) · [`array_argmax`](../a-1/array_argmax.md) · [`array_argmin`](../a-1/array_argmin.md) · [`array_axpby`](../a-1/array_axpby.md)
<!-- END GENERATED -->

Multiplies every element by one value, writing back into the array.

## Details

- `array_scale_inplace(a, scalar)` stores `a[i] * scalar` in `a[i]`.
- One call takes no result buffer and the array is both input and output.

## Examples

### Basic Examples

```ts
const a = new Float64Array([1, 2]);
array_scale_inplace(a, 10);
Array.from(a); // => [10, 20]
```

## See Also

[array_scale](array_scale.md) writes to a separate result, and [array_axpby](../a-1/array_axpby.md) combines two scaled arrays.
