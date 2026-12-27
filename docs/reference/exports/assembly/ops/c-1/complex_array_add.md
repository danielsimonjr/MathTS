# complex_array_add

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-array.ts)

**Surfaces:** package root

**Usage**

```ts
complex_array_add(a: Float64Array, b: Float64Array, result: Float64Array): void
```

**See Also:** [`complex_array_abs`](complex_array_abs.md) · [`complex_array_abs_squared`](complex_array_abs_squared.md) · [`complex_array_add_inplace`](complex_array_add_inplace.md) · [`complex_array_arg`](complex_array_arg.md) · [`complex_array_conj`](complex_array_conj.md) · [`complex_array_conj_inplace`](complex_array_conj_inplace.md) · [`complex_array_copy`](complex_array_copy.md) · [`complex_array_div`](complex_array_div.md)
<!-- END GENERATED -->

Adds two complex arrays element-wise.

## Details

- `complex_array_add(a, b, result)` adds each interleaved pair with one real and one imaginary addition, into `result`.
- The kernel truncates to the shortest of the three buffers, so a short `result` drops the tail instead of trapping.

## Examples

### Basic Examples

```ts
const r = complex_array_zeros(2);
complex_array_add(complex_array_fill(2, 3, -4), complex_array_ones(2), r);
Array.from(r); // => [4, -4, 4, -4]
```

## See Also

[complex_array_sub](../c-2/complex_array_sub.md) is the inverse step, and [complex_array_add_inplace](complex_array_add_inplace.md) writes back into the first array.
