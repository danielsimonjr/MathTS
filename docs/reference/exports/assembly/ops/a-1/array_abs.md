# array_abs

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/array.ts)

**Surfaces:** package root

**Usage**

```ts
array_abs(a: Float64Array, result: Float64Array): void
```

**See Also:** [`array_add`](array_add.md) · [`array_add_inplace`](array_add_inplace.md) · [`array_add_scalar`](array_add_scalar.md) · [`array_add_scalar_inplace`](array_add_scalar_inplace.md) · [`array_argmax`](array_argmax.md) · [`array_argmin`](array_argmin.md) · [`array_axpby`](array_axpby.md) · [`array_clamp_inplace`](array_clamp_inplace.md)
<!-- END GENERATED -->

Absolute value of every element, written to `result`.

## Details

- `array_abs(a, result)` computes `abs(a[i])` for every `i` and stores it in `result[i]`; `a` is left unchanged.
- `result` must hold at least `a.length` elements; a shorter `result` traps with an out-of-range abort. A longer `result` keeps its extra elements untouched.
- The kernel runs on the stub-heap copies of the inputs, and the JS entry releases them automatically after the call.

## Examples

### Basic Examples

```ts
const a = new Float64Array([-1, 4, -9]);
const r = new Float64Array(3);
array_abs(a, r);
Array.from(r); // => [1, 4, 9]
```

## See Also

[array_neg](../a-2/array_neg.md) negates every element, and the scalar kernel [abs_f64](abs_f64.md) takes one value.
