# complex_array_sum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-array.ts)

**Surfaces:** package root

**Usage**

```ts
complex_array_sum(a: Float64Array): Complex
```

**See Also:** [`complex_array_abs`](../c-1/complex_array_abs.md) · [`complex_array_abs_squared`](../c-1/complex_array_abs_squared.md) · [`complex_array_add`](../c-1/complex_array_add.md) · [`complex_array_add_inplace`](../c-1/complex_array_add_inplace.md) · [`complex_array_arg`](../c-1/complex_array_arg.md) · [`complex_array_conj`](../c-1/complex_array_conj.md) · [`complex_array_conj_inplace`](../c-1/complex_array_conj_inplace.md) · [`complex_array_copy`](../c-1/complex_array_copy.md)
<!-- END GENERATED -->

Sum of a complex array.

## Details

- `complex_array_sum(a)` returns the managed value of the real sums and imaginary sums of the interleaved buffer.
- An empty buffer gives the managed zero, and a `NaN` or `Infinity` slot propagates into it.
- Read the result with [complex_to_polar](../c-4/complex_to_polar.md) or a magnitude kernel.

## Examples

### Basic Examples

```ts
const s = complex_array_sum(complex_array_fill(2, 3, -4));
Array.from(wasm.complex_to_polar(s)); // => [10, -0.9272952180016122]
```

## See Also

[complex_array_mean](complex_array_mean.md) divides it by the count, and [array_sum](../a-2/array_sum.md) sums a real array.
