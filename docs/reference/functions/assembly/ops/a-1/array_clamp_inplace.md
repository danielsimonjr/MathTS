# array_clamp_inplace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/array.ts)

**Surfaces:** package root

**Usage**

```ts
array_clamp_inplace(a: Float64Array, lo: f64, hi: f64): void
```

**See Also:** [`array_abs`](array_abs.md) · [`array_add`](array_add.md) · [`array_add_inplace`](array_add_inplace.md) · [`array_add_scalar`](array_add_scalar.md) · [`array_add_scalar_inplace`](array_add_scalar_inplace.md) · [`array_argmax`](array_argmax.md) · [`array_argmin`](array_argmin.md) · [`array_axpby`](array_axpby.md)
<!-- END GENERATED -->

Clamps every element into `[lo, hi]`.

## Details

- `array_clamp_inplace(a, lo, hi)` replaces every `a[i]` above `hi` by `hi` and every value below `lo` by `lo`; values inside keep their sign and value.
- The kernel evaluates `max(lo, min(hi, a[i]))`, and a `NaN` element stays `NaN`.
- No result buffer: the array is the output.

## Examples

### Basic Examples

```ts
const a = new Float64Array([1, 7]);
array_clamp_inplace(a, 0, 5);
Array.from(a); // => [1, 5]
```

## See Also

[clamp_f64](../c-1/clamp_f64.md) clamps one scalar, and [array_max](array_max.md) and [array_min](array_min.md) give the unclamped extremes.
