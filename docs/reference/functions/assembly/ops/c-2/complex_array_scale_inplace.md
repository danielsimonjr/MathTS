# complex_array_scale_inplace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-array.ts)

**Surfaces:** package root

**Usage**

```ts
complex_array_scale_inplace(a: Float64Array, scalar: f64): void
```

**See Also:** [`complex_array_abs`](../c-1/complex_array_abs.md) · [`complex_array_abs_squared`](../c-1/complex_array_abs_squared.md) · [`complex_array_add`](../c-1/complex_array_add.md) · [`complex_array_add_inplace`](../c-1/complex_array_add_inplace.md) · [`complex_array_arg`](../c-1/complex_array_arg.md) · [`complex_array_conj`](../c-1/complex_array_conj.md) · [`complex_array_conj_inplace`](../c-1/complex_array_conj_inplace.md) · [`complex_array_copy`](../c-1/complex_array_copy.md)
<!-- END GENERATED -->

Scales a complex array by a real scalar, in place.

## Details

- `complex_array_scale_inplace(a, scalar)` multiplies every `a[i]` by `scalar`, touching all `2n` interleaved slots.
- One pass touches no auxiliary buffer, and a `scalar` of `0` clears every slot.

## Examples

### Basic Examples

```ts
const a = complex_array_zeros(2);
complex_array_scale_inplace(a, 10);
Array.from(a); // => [0, 0, 0, 0]
```

## See Also

[complex_array_scale_real](complex_array_scale_real.md) writes to a separate result, and [complex_array_scale_complex](complex_array_scale_complex.md) scales by a complex value.
