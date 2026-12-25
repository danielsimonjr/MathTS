# array_add_scalar

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/array.ts)

**Surfaces:** package root

**Usage**

```ts
array_add_scalar(a: Float64Array, scalar: f64, result: Float64Array): void
```

**See Also:** [`array_abs`](array_abs.md) · [`array_add`](array_add.md) · [`array_add_inplace`](array_add_inplace.md) · [`array_add_scalar_inplace`](array_add_scalar_inplace.md) · [`array_argmax`](array_argmax.md) · [`array_argmin`](array_argmin.md) · [`array_axpby`](array_axpby.md) · [`array_clamp_inplace`](array_clamp_inplace.md)
<!-- END GENERATED -->

Adds one value to every element, written to `result`.

## Details

- `array_add_scalar(a, scalar, result)` stores `a[i] + scalar` in `result[i]`; `a` keeps its values.
- `result` needs `a.length` elements; a shorter `result` traps with an out-of-range abort.
- The in-place variant [array_add_scalar_inplace](array_add_scalar_inplace.md) writes back into `a`.

## Examples

### Basic Examples

```ts
const r = new Float64Array(2);
array_add_scalar(new Float64Array([1, 2]), 10, r);
Array.from(r); // => [11, 12]
```

## See Also

[array_add](array_add.md) adds a second array, and [array_scale](../a-2/array_scale.md) multiplies every element by one value.
