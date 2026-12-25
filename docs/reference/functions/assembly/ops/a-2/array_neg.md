# array_neg

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/array.ts)

**Surfaces:** package root

**Usage**

```ts
array_neg(a: Float64Array, result: Float64Array): void
```

**See Also:** [`array_abs`](../a-1/array_abs.md) · [`array_add`](../a-1/array_add.md) · [`array_add_inplace`](../a-1/array_add_inplace.md) · [`array_add_scalar`](../a-1/array_add_scalar.md) · [`array_add_scalar_inplace`](../a-1/array_add_scalar_inplace.md) · [`array_argmax`](../a-1/array_argmax.md) · [`array_argmin`](../a-1/array_argmin.md) · [`array_axpby`](../a-1/array_axpby.md)
<!-- END GENERATED -->

Negates every element, written to `result`.

## Details

- `array_neg(a, result)` stores `-a[i]` in `result[i]`; `a` keeps its values.
- Negation is exact and never overflows; a `NaN` element stays `NaN`, and `-0` stays `-0`.

## Examples

### Basic Examples

```ts
const r = new Float64Array(2);
array_neg(new Float64Array([1, -2]), r);
Array.from(r); // => [-1, 2]
```

## See Also

[array_abs](../a-1/array_abs.md) strips the sign of every element, and [neg_f64](../n-v/neg_f64.md) negates one scalar.
