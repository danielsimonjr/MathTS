# complex_array_scale_complex

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-array.ts)

**Surfaces:** package root

**Usage**

```ts
complex_array_scale_complex(a: Float64Array, re: f64, im: f64, result: Float64Array): void
```

**See Also:** [`complex_array_abs`](../c-1/complex_array_abs.md) · [`complex_array_abs_squared`](../c-1/complex_array_abs_squared.md) · [`complex_array_add`](../c-1/complex_array_add.md) · [`complex_array_add_inplace`](../c-1/complex_array_add_inplace.md) · [`complex_array_arg`](../c-1/complex_array_arg.md) · [`complex_array_conj`](../c-1/complex_array_conj.md) · [`complex_array_conj_inplace`](../c-1/complex_array_conj_inplace.md) · [`complex_array_copy`](../c-1/complex_array_copy.md)
<!-- END GENERATED -->

Multiplies a complex array by one complex scale.

## Details

- `complex_array_scale_complex(a, re, im, result)` multiplies each interleaved pair by the complex value `re + im*i`: `result` needs the interleaved length of `a`.
- The kernel truncates pairs to the shorter buffer, so a short `result` drops the tail without a trap.

## Examples

### Basic Examples

```ts
const r = complex_array_zeros(2);
complex_array_scale_complex(complex_array_fill(2, 3, -4), 0, 1, r);
Array.from(r); // => [4, 3, 4, 3]
```

## See Also

[complex_array_scale_real](complex_array_scale_real.md) scales by a plain number, and [complex_mul](../c-3/complex_mul.md) multiplies two managed values.
