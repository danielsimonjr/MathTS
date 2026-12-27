# array_log

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/array.ts)

**Surfaces:** package root

**Usage**

```ts
array_log(a: Float64Array, result: Float64Array): void
```

**See Also:** [`array_abs`](array_abs.md) · [`array_add`](array_add.md) · [`array_add_inplace`](array_add_inplace.md) · [`array_add_scalar`](array_add_scalar.md) · [`array_add_scalar_inplace`](array_add_scalar_inplace.md) · [`array_argmax`](array_argmax.md) · [`array_argmin`](array_argmin.md) · [`array_axpby`](array_axpby.md)
<!-- END GENERATED -->

Natural logarithm of every element, written to `result`.

## Details

- `array_log(a, result)` stores `Math.log(a[i])` in `result[i]`; `a` keeps its values.
- A zero element gives `-Infinity`, a negative element gives `NaN`, and the kernel never traps.
- `result` needs `a.length` elements; a shorter `result` traps with an out-of-range abort.

## Examples

### Basic Examples

```ts
const r = new Float64Array(2);
array_log(new Float64Array([1, Math.E]), r);
Array.from(r); // => [0, 1]
```

## See Also

[array_exp](array_exp.md) inverts it, and [log_f64](../d-l/log_f64.md) computes one scalar.
