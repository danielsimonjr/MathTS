# array_add_inplace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/array.ts)

**Surfaces:** package root

**Usage**

```ts
array_add_inplace(a: Float64Array, b: Float64Array): void
```

**See Also:** [`array_abs`](array_abs.md) · [`array_add`](array_add.md) · [`array_add_scalar`](array_add_scalar.md) · [`array_add_scalar_inplace`](array_add_scalar_inplace.md) · [`array_argmax`](array_argmax.md) · [`array_argmin`](array_argmin.md) · [`array_axpby`](array_axpby.md) · [`array_clamp_inplace`](array_clamp_inplace.md)
<!-- END GENERATED -->

Adds two arrays element-wise, writing the sum back into the first.

## Details

- `array_add_inplace(a, b)` stores `a[i] + b[i]` in `a[i]`; `b` keeps its values.
- Both arrays need the same length; the kernel reads and writes the full length of `a`.
- The out-of-place variant [array_add](array_add.md) writes to a third array instead.

## Examples

### Basic Examples

```ts
const a = new Float64Array([1, 2]);
array_add_inplace(a, new Float64Array([5, 6]));
Array.from(a); // => [6, 8]
```

## See Also

[array_add](array_add.md) writes the sum to a separate result, and [array_scale_inplace](../a-2/array_scale_inplace.md) scales one array in place.
