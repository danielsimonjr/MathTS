# complex_array_mean

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-array.ts)

**Surfaces:** package root

**Usage**

```ts
complex_array_mean(a: Float64Array): Complex
```

**See Also:** [`complex_array_abs`](../c-1/complex_array_abs.md) · [`complex_array_abs_squared`](../c-1/complex_array_abs_squared.md) · [`complex_array_add`](../c-1/complex_array_add.md) · [`complex_array_add_inplace`](../c-1/complex_array_add_inplace.md) · [`complex_array_arg`](../c-1/complex_array_arg.md) · [`complex_array_conj`](../c-1/complex_array_conj.md) · [`complex_array_conj_inplace`](../c-1/complex_array_conj_inplace.md) · [`complex_array_copy`](../c-1/complex_array_copy.md)
<!-- END GENERATED -->

Mean of a complex array.

## Details

- `complex_array_mean(a)` returns the managed value of `complex_array_sum(a) / n`, with `n = a.length / 2`.
- An empty buffer gives `NaN + NaN*i` as a managed value; read it with a magnitude kernel.

## Examples

### Basic Examples

```ts
const m = complex_array_mean(complex_array_fill(2, 3, -4));
Array.from(wasm.complex_to_polar(m)); // => [5, -0.9272952180016122]
```

## See Also

[complex_array_sum](complex_array_sum.md) gives the numerator, and [complex_array_norm](complex_array_norm.md) the Euclidean norm instead.
