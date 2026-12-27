# array_scale

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/array.ts)

**Surfaces:** package root

**Usage**

```ts
array_scale(a: Float64Array, scalar: f64, result: Float64Array): void
```

**See Also:** [`array_abs`](../a-1/array_abs.md) · [`array_add`](../a-1/array_add.md) · [`array_add_inplace`](../a-1/array_add_inplace.md) · [`array_add_scalar`](../a-1/array_add_scalar.md) · [`array_add_scalar_inplace`](../a-1/array_add_scalar_inplace.md) · [`array_argmax`](../a-1/array_argmax.md) · [`array_argmin`](../a-1/array_argmin.md) · [`array_axpby`](../a-1/array_axpby.md)
<!-- END GENERATED -->

Multiplies every element by one value, written to `result`.

## Details

- `array_scale(a, scalar, result)` stores `a[i] * scalar` in `result[i]`; `a` keeps its values.
- `result` needs `a.length` elements; a shorter `result` traps with an out-of-range abort.
- The in-place variant [array_scale_inplace](array_scale_inplace.md) writes back into `a`.

## Examples

### Basic Examples

```ts
const r = new Float64Array(2);
array_scale(new Float64Array([1, 2]), 10, r);
Array.from(r); // => [10, 20]
```

## See Also

[array_add_scalar](../a-1/array_add_scalar.md) adds one value to every element, and [array_axpby](../a-1/array_axpby.md) combines two scaled arrays.
