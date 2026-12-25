# array_exp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/array.ts)

**Surfaces:** package root

**Usage**

```ts
array_exp(a: Float64Array, result: Float64Array): void
```

**See Also:** [`array_abs`](array_abs.md) · [`array_add`](array_add.md) · [`array_add_inplace`](array_add_inplace.md) · [`array_add_scalar`](array_add_scalar.md) · [`array_add_scalar_inplace`](array_add_scalar_inplace.md) · [`array_argmax`](array_argmax.md) · [`array_argmin`](array_argmin.md) · [`array_axpby`](array_axpby.md)
<!-- END GENERATED -->

Natural exponential of every element, written to `result`.

## Details

- `array_exp(a, result)` stores `e^a[i]` in `result[i]`; `a` keeps its values.
- The kernel lowers to the WebAssembly `exp` approximation, so the values differ from `Math.exp` by about one unit in the last place.
- `result` needs `a.length` elements; a shorter `result` traps with an out-of-range abort.

## Examples

### Basic Examples

```ts
const r = new Float64Array(2);
array_exp(new Float64Array([0, 1]), r);
Array.from(r); // => [1, 2.7182818284590455]
```

## See Also

[array_log](array_log.md) inverts it, and [exp_f64](../d-l/exp_f64.md) computes one scalar.
