# complex_array_conj

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-array.ts)

**Surfaces:** package root

**Usage**

```ts
complex_array_conj(a: Float64Array, result: Float64Array): void
```

**See Also:** [`complex_array_abs`](complex_array_abs.md) · [`complex_array_abs_squared`](complex_array_abs_squared.md) · [`complex_array_add`](complex_array_add.md) · [`complex_array_add_inplace`](complex_array_add_inplace.md) · [`complex_array_arg`](complex_array_arg.md) · [`complex_array_conj_inplace`](complex_array_conj_inplace.md) · [`complex_array_copy`](complex_array_copy.md) · [`complex_array_div`](complex_array_div.md)
<!-- END GENERATED -->

Conjugates every complex element, written to `result`.

## Details

- `complex_array_conj(a, result)` copies every real slot and negates every imaginary slot of the interleaved buffer.
- The kernel truncates to the shorter buffer; the in-place variant [complex_array_conj_inplace](complex_array_conj_inplace.md) writes back into `a`.

## Examples

### Basic Examples

```ts
const r = complex_array_zeros(2);
complex_array_conj(complex_array_fill(2, 3, -4), r);
Array.from(r); // => [3, 4, 3, 4]
```

## See Also

[complex_array_conj_inplace](complex_array_conj_inplace.md) conjugates in place, and [complex_array_neg](../c-2/complex_array_neg.md) flips both parts.
