# complex_array_fill

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-array.ts)

**Surfaces:** package root

**Usage**

```ts
complex_array_fill(n: i32, re: f64, im: f64): Float64Array
```

**See Also:** [`complex_array_abs`](complex_array_abs.md) · [`complex_array_abs_squared`](complex_array_abs_squared.md) · [`complex_array_add`](complex_array_add.md) · [`complex_array_add_inplace`](complex_array_add_inplace.md) · [`complex_array_arg`](complex_array_arg.md) · [`complex_array_conj`](complex_array_conj.md) · [`complex_array_conj_inplace`](complex_array_conj_inplace.md) · [`complex_array_copy`](complex_array_copy.md)
<!-- END GENERATED -->

Creates a complex array filled with one complex value.

## Details

- `complex_array_fill(n, re, im)` returns an interleaved `Float64Array` of length `2*n` with every element `re + im*i`.
- A negative `n` traps with the bounds check of the multiplication.

## Examples

### Basic Examples

```ts
Array.from(complex_array_fill(2, 3, -4)); // => [3, -4, 3, -4]
```

## See Also

[complex_array_zeros](../c-2/complex_array_zeros.md) and [complex_array_ones](../c-2/complex_array_ones.md) fill with the two unit values.
