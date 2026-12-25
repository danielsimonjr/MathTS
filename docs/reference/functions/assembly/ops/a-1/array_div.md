# array_div

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/array.ts)

**Surfaces:** package root

**Usage**

```ts
array_div(a: Float64Array, b: Float64Array, result: Float64Array): void
```

**See Also:** [`array_abs`](array_abs.md) · [`array_add`](array_add.md) · [`array_add_inplace`](array_add_inplace.md) · [`array_add_scalar`](array_add_scalar.md) · [`array_add_scalar_inplace`](array_add_scalar_inplace.md) · [`array_argmax`](array_argmax.md) · [`array_argmin`](array_argmin.md) · [`array_axpby`](array_axpby.md)
<!-- END GENERATED -->

Divides two arrays element-wise, written to `result`.

## Details

- `array_div(a, b, result)` stores `a[i] / b[i]` in `result[i]`; the two inputs keep their values.
- A zero divisor gives `Infinity`, `-Infinity` or `NaN` per the IEEE rules; the kernel never traps.
- All three arrays need the same length.

## Examples

### Basic Examples

```ts
const r = new Float64Array(2);
array_div(new Float64Array([1, 2]), new Float64Array([2, 5]), r);
Array.from(r); // => [0.5, 0.4]
```

## See Also

[array_mul](../a-2/array_mul.md) multiplies element-wise, and [div_f64](../d-l/div_f64.md) divides two scalars.
