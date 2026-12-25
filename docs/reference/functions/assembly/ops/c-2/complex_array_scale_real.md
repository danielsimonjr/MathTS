# complex_array_scale_real

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-array.ts)

**Surfaces:** package root

**Usage**

```ts
complex_array_scale_real(a: Float64Array, scalar: f64, result: Float64Array): void
```

**See Also:** [`complex_array_abs`](../c-1/complex_array_abs.md) · [`complex_array_abs_squared`](../c-1/complex_array_abs_squared.md) · [`complex_array_add`](../c-1/complex_array_add.md) · [`complex_array_add_inplace`](../c-1/complex_array_add_inplace.md) · [`complex_array_arg`](../c-1/complex_array_arg.md) · [`complex_array_conj`](../c-1/complex_array_conj.md) · [`complex_array_conj_inplace`](../c-1/complex_array_conj_inplace.md) · [`complex_array_copy`](../c-1/complex_array_copy.md)
<!-- END GENERATED -->

Scales a complex array by one real value, written to `result`.

## Details

- `complex_array_scale_real(a, scalar, result)` multiplies every interleaved slot by `scalar` and writes `min(a.length, result.length)` slots.
- The kernel truncates to the shorter buffer, so a short `result` drops the tail without a trap.

## Examples

### Basic Examples

```ts
const r = complex_array_zeros(2);
complex_array_scale_real(complex_array_fill(2, 3, -4), 2, r);
Array.from(r); // => [6, -8, 6, -8]
```

## See Also

[complex_array_scale_complex](complex_array_scale_complex.md) scales by a complex value, and [complex_array_scale_inplace](complex_array_scale_inplace.md) scales in place.
