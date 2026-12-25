# array_cos

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/array.ts)

**Surfaces:** package root

**Usage**

```ts
array_cos(a: Float64Array, result: Float64Array): void
```

**See Also:** [`array_abs`](array_abs.md) · [`array_add`](array_add.md) · [`array_add_inplace`](array_add_inplace.md) · [`array_add_scalar`](array_add_scalar.md) · [`array_add_scalar_inplace`](array_add_scalar_inplace.md) · [`array_argmax`](array_argmax.md) · [`array_argmin`](array_argmin.md) · [`array_axpby`](array_axpby.md)
<!-- END GENERATED -->

Cosine of every element, in radians, written to `result`.

## Details

- `array_cos(a, result)` stores `Math.cos(a[i])` in `result[i]`; `a` keeps its values.
- `result` needs `a.length` elements; a shorter `result` traps with an out-of-range abort.
- The kernel lowers to the WebAssembly `cos` approximation, so the values match the JS `Math.cos` to the last unit in the last place.

## Examples

### Basic Examples

```ts
const r = new Float64Array(2);
array_cos(new Float64Array([0, Math.PI]), r);
Array.from(r); // => [1, -1]
```

## See Also

[array_sin](../a-2/array_sin.md) uses the same shape for the sine, and [cos_f64](../c-4/cos_f64.md) computes one scalar.
