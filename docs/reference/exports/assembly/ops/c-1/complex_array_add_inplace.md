# complex_array_add_inplace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-array.ts)

**Surfaces:** package root

**Usage**

```ts
complex_array_add_inplace(a: Float64Array, b: Float64Array): void
```

**See Also:** [`complex_array_abs`](complex_array_abs.md) · [`complex_array_abs_squared`](complex_array_abs_squared.md) · [`complex_array_add`](complex_array_add.md) · [`complex_array_arg`](complex_array_arg.md) · [`complex_array_conj`](complex_array_conj.md) · [`complex_array_conj_inplace`](complex_array_conj_inplace.md) · [`complex_array_copy`](complex_array_copy.md) · [`complex_array_div`](complex_array_div.md)
<!-- END GENERATED -->

Adds a complex buffer into another, in place.

## Details

- `complex_array_add_inplace(a, b)` stores `a[i] + b[i]` in every interleaved slot of `a`.
- The kernel truncates to the shorter buffer, so a longer `b` leaves the extra elements of `a` untouched.

## Examples

### Basic Examples

```ts
const a = complex_array_zeros(2);
complex_array_add_inplace(a, complex_array_ones(2));
Array.from(a); // => [1, 0, 1, 0]
```

## See Also

[complex_array_add](complex_array_add.md) writes to a separate result, and [complex_array_scale_inplace](../c-2/complex_array_scale_inplace.md) scales in place.
