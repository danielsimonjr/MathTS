# complex_array_neg

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-array.ts)

**Surfaces:** package root

**Usage**

```ts
complex_array_neg(a: Float64Array, result: Float64Array): void
```

**See Also:** [`complex_array_abs`](../c-1/complex_array_abs.md) · [`complex_array_abs_squared`](../c-1/complex_array_abs_squared.md) · [`complex_array_add`](../c-1/complex_array_add.md) · [`complex_array_add_inplace`](../c-1/complex_array_add_inplace.md) · [`complex_array_arg`](../c-1/complex_array_arg.md) · [`complex_array_conj`](../c-1/complex_array_conj.md) · [`complex_array_conj_inplace`](../c-1/complex_array_conj_inplace.md) · [`complex_array_copy`](../c-1/complex_array_copy.md)
<!-- END GENERATED -->

Negates every complex element, written to `result`.

## Details

- `complex_array_neg(a, result)` negates every interleaved slot, so both parts flip.
- The kernel truncates to the shorter buffer; negation is exact and never overflows.

## Examples

### Basic Examples

```ts
const r = complex_array_zeros(2);
complex_array_neg(complex_array_fill(2, 3, -4), r);
Array.from(r); // => [-3, 4, -3, 4]
```

## See Also

[complex_array_conj](../c-1/complex_array_conj.md) flips one part, and [complex_array_scale_real](complex_array_scale_real.md) scales by a negative real to the same effect.
