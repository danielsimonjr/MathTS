# complex_array_arg

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-array.ts)

**Surfaces:** package root

**Usage**

```ts
complex_array_arg(a: Float64Array, result: Float64Array): void
```

**See Also:** [`complex_array_abs`](complex_array_abs.md) · [`complex_array_abs_squared`](complex_array_abs_squared.md) · [`complex_array_add`](complex_array_add.md) · [`complex_array_add_inplace`](complex_array_add_inplace.md) · [`complex_array_conj`](complex_array_conj.md) · [`complex_array_conj_inplace`](complex_array_conj_inplace.md) · [`complex_array_copy`](complex_array_copy.md) · [`complex_array_div`](complex_array_div.md)
<!-- END GENERATED -->

Phase angle of every complex element.

## Details

- `complex_array_arg(a, result)` stores `Math.atan2(im, re)` of each interleaved pair in `result[i]`, so `result` needs `a.length / 2` elements.
- The angles lie in `(-π, π]`, and the pair `(0, 0)` gives `0`.

## Examples

### Basic Examples

```ts
const r = new Float64Array(2);
complex_array_arg(complex_array_fill(2, 3, -4), r);
Array.from(r); // => [-0.9272952180016122, -0.9272952180016122]
```

## See Also

[complex_array_abs](complex_array_abs.md) gives the magnitudes, and [complex_array_real](../c-2/complex_array_real.md) extracts the real parts.
