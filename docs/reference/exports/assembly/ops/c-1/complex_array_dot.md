# complex_array_dot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-array.ts)

**Surfaces:** package root

**Usage**

```ts
complex_array_dot(a: Float64Array, b: Float64Array): Complex
```

**See Also:** [`complex_array_abs`](complex_array_abs.md) · [`complex_array_abs_squared`](complex_array_abs_squared.md) · [`complex_array_add`](complex_array_add.md) · [`complex_array_add_inplace`](complex_array_add_inplace.md) · [`complex_array_arg`](complex_array_arg.md) · [`complex_array_conj`](complex_array_conj.md) · [`complex_array_conj_inplace`](complex_array_conj_inplace.md) · [`complex_array_copy`](complex_array_copy.md)
<!-- END GENERATED -->

Dot product of two complex arrays.

## Details

- `complex_array_dot(a, b)` returns the managed value of `sum(a[i] * conj(b[i]))`, the inner product of the two interleaved buffers.
- The kernel truncates to the shorter buffer, and a `NaN` or `Infinity` element propagates into the sum.
- Read the result with [complex_to_polar](../c-4/complex_to_polar.md) or a magnitude kernel.

## Examples

### Basic Examples

```ts
const d = complex_array_dot(complex_array_fill(2, 3, -4), complex_array_ones(2));
Array.from(wasm.complex_to_polar(d)); // => [10, -0.9272952180016122]
```

## See Also

[complex_array_sum](../c-2/complex_array_sum.md) sums one buffer, and [complex_array_norm](../c-2/complex_array_norm.md) gives the Euclidean norm.
