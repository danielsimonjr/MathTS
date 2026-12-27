# complex_array_mul

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-array.ts)

**Surfaces:** package root

**Usage**

```ts
complex_array_mul(a: Float64Array, b: Float64Array, result: Float64Array): void
```

**See Also:** [`complex_array_abs`](../c-1/complex_array_abs.md) · [`complex_array_abs_squared`](../c-1/complex_array_abs_squared.md) · [`complex_array_add`](../c-1/complex_array_add.md) · [`complex_array_add_inplace`](../c-1/complex_array_add_inplace.md) · [`complex_array_arg`](../c-1/complex_array_arg.md) · [`complex_array_conj`](../c-1/complex_array_conj.md) · [`complex_array_conj_inplace`](../c-1/complex_array_conj_inplace.md) · [`complex_array_copy`](../c-1/complex_array_copy.md)
<!-- END GENERATED -->

Multiplies complex arrays element-wise.

## Details

- `complex_array_mul(a, b, result)` computes `(re*re' - im*im') + (re*im' + im*re')*i` for each interleaved pair, into `result`.
- The kernel truncates to the shortest of the three buffers, so a short `result` drops the tail without a trap.

## Examples

### Basic Examples

```ts
const r = complex_array_zeros(2);
complex_array_mul(complex_array_fill(2, 3, -4), complex_array_fill(2, 3, -4), r);
Array.from(r); // => [-7, -24, -7, -24]
```

## See Also

[complex_array_div](../c-1/complex_array_div.md) is the inverse step, and [complex_array_scale_complex](complex_array_scale_complex.md) multiplies by one complex scale.
