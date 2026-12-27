# array_add

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/array.ts)

**Surfaces:** package root

**Usage**

```ts
array_add(a: Float64Array, b: Float64Array, result: Float64Array): void
```

**See Also:** [`array_abs`](array_abs.md) · [`array_add_inplace`](array_add_inplace.md) · [`array_add_scalar`](array_add_scalar.md) · [`array_add_scalar_inplace`](array_add_scalar_inplace.md) · [`array_argmax`](array_argmax.md) · [`array_argmin`](array_argmin.md) · [`array_axpby`](array_axpby.md) · [`array_clamp_inplace`](array_clamp_inplace.md)
<!-- END GENERATED -->

Adds two arrays element-wise, written to `result`.

## Details

- `array_add(a, b, result)` stores `a[i] + b[i]` in `result[i]`; `a` and `b` keep their values.
- All three arrays need the same length; a shorter `result` traps with an out-of-range abort, because the kernel reads and writes the full length of `a`.
- The in-place variant [array_add_inplace](array_add_inplace.md) writes the sum back into `a`.

## Examples

### Basic Examples

```ts
const r = new Float64Array(2);
array_add(new Float64Array([1, 2]), new Float64Array([10, 20]), r);
Array.from(r); // => [11, 22]
```

## See Also

[array_sub](../a-2/array_sub.md) subtracts, [array_mul](../a-2/array_mul.md) and [array_div](array_div.md) divide element-wise, and [array_add_scalar](array_add_scalar.md) adds one value to every element.
