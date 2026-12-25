# complex_array_exp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-array.ts)

**Surfaces:** package root

**Usage**

```ts
complex_array_exp(a: Float64Array, result: Float64Array): void
```

**See Also:** [`complex_array_abs`](complex_array_abs.md) · [`complex_array_abs_squared`](complex_array_abs_squared.md) · [`complex_array_add`](complex_array_add.md) · [`complex_array_add_inplace`](complex_array_add_inplace.md) · [`complex_array_arg`](complex_array_arg.md) · [`complex_array_conj`](complex_array_conj.md) · [`complex_array_conj_inplace`](complex_array_conj_inplace.md) · [`complex_array_copy`](complex_array_copy.md)
<!-- END GENERATED -->

Complex exponential of every element.

## Details

- `complex_array_exp(a, result)` computes `exp(re) * (cos(im) + sin(im)*i)` for each interleaved pair, into `result` of the same length.
- The kernel truncates to the shorter buffer, and a large real part overflows to `Infinity` in the pair.

## Examples

### Basic Examples

```ts
const r = complex_array_zeros(2);
complex_array_exp(complex_array_ones(2), r);
Array.from(r); // => [2.7182818284590455, 0, 2.7182818284590455, 0]
```

## See Also

[complex_array_log](../c-2/complex_array_log.md) inverts it, and [complex_exp](../c-3/complex_exp.md) computes one managed value.
