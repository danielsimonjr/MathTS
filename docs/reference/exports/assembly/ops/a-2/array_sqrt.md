# array_sqrt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/array.ts)

**Surfaces:** package root

**Usage**

```ts
array_sqrt(a: Float64Array, result: Float64Array): void
```

**See Also:** [`array_abs`](../a-1/array_abs.md) · [`array_add`](../a-1/array_add.md) · [`array_add_inplace`](../a-1/array_add_inplace.md) · [`array_add_scalar`](../a-1/array_add_scalar.md) · [`array_add_scalar_inplace`](../a-1/array_add_scalar_inplace.md) · [`array_argmax`](../a-1/array_argmax.md) · [`array_argmin`](../a-1/array_argmin.md) · [`array_axpby`](../a-1/array_axpby.md)
<!-- END GENERATED -->

Square root of every element, written to `result`.

## Details

- `array_sqrt(a, result)` stores `Math.sqrt(a[i])` in `result[i]`; `a` keeps its values.
- A negative element gives `NaN`; the kernel never traps.
- `result` needs `a.length` elements; a shorter `result` traps with an out-of-range abort.

## Examples

### Basic Examples

```ts
const r = new Float64Array(2);
array_sqrt(new Float64Array([4, 9]), r);
Array.from(r); // => [2, 3]
```

## See Also

[array_square](array_square.md) is the inverse step, and [sqrt_f64](../n-v/sqrt_f64.md) computes one scalar.
