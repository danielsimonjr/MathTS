# array_sin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/array.ts)

**Surfaces:** package root

**Usage**

```ts
array_sin(a: Float64Array, result: Float64Array): void
```

**See Also:** [`array_abs`](../a-1/array_abs.md) · [`array_add`](../a-1/array_add.md) · [`array_add_inplace`](../a-1/array_add_inplace.md) · [`array_add_scalar`](../a-1/array_add_scalar.md) · [`array_add_scalar_inplace`](../a-1/array_add_scalar_inplace.md) · [`array_argmax`](../a-1/array_argmax.md) · [`array_argmin`](../a-1/array_argmin.md) · [`array_axpby`](../a-1/array_axpby.md)
<!-- END GENERATED -->

Sine of every element, in radians, written to `result`.

## Details

- `array_sin(a, result)` stores the sine of every `a[i]` in `result[i]`; `a` keeps its values.
- The kernel lowers to the WebAssembly `sin` approximation, so the values match `Math.sin` to within about one unit in the last place.
- `result` needs `a.length` elements; a shorter `result` traps with an out-of-range abort.

## Examples

### Basic Examples

```ts
const r = new Float64Array(2);
array_sin(new Float64Array([0, Math.PI / 2]), r);
Array.from(r); // => [0, 1]
```

## See Also

[array_cos](../a-1/array_cos.md) is the companion kernel, and [sin_f64](../n-v/sin_f64.md) computes one scalar.
