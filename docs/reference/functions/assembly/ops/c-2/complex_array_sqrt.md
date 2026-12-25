# complex_array_sqrt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-array.ts)

**Surfaces:** package root

**Usage**

```ts
complex_array_sqrt(a: Float64Array, result: Float64Array): void
```

**See Also:** [`complex_array_abs`](../c-1/complex_array_abs.md) · [`complex_array_abs_squared`](../c-1/complex_array_abs_squared.md) · [`complex_array_add`](../c-1/complex_array_add.md) · [`complex_array_add_inplace`](../c-1/complex_array_add_inplace.md) · [`complex_array_arg`](../c-1/complex_array_arg.md) · [`complex_array_conj`](../c-1/complex_array_conj.md) · [`complex_array_conj_inplace`](../c-1/complex_array_conj_inplace.md) · [`complex_array_copy`](../c-1/complex_array_copy.md)
<!-- END GENERATED -->

Complex square root of every element.

## Details

- `complex_array_sqrt(a, result)` computes `sqrt(|z|)` scaled by the half-angle for each interleaved pair, so the real part of the result is non-negative.
- The kernel truncates to the shorter buffer, and a negative real pair stays the correct square root of the value.

## Examples

### Basic Examples

```ts
const r = complex_array_zeros(2);
complex_array_sqrt(complex_array_fill(2, 3, -4), r);
Array.from(r); // => [2, -1, 2, -1]
```

## See Also

[complex_array_mul](complex_array_mul.md) is the inverse step, and [complex_sqrt](../c-3/complex_sqrt.md) computes one managed value.
