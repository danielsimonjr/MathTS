# complex_array_ones

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-array.ts)

**Surfaces:** package root

**Usage**

```ts
complex_array_ones(n: i32): Float64Array
```

**See Also:** [`complex_array_abs`](../c-1/complex_array_abs.md) · [`complex_array_abs_squared`](../c-1/complex_array_abs_squared.md) · [`complex_array_add`](../c-1/complex_array_add.md) · [`complex_array_add_inplace`](../c-1/complex_array_add_inplace.md) · [`complex_array_arg`](../c-1/complex_array_arg.md) · [`complex_array_conj`](../c-1/complex_array_conj.md) · [`complex_array_conj_inplace`](../c-1/complex_array_conj_inplace.md) · [`complex_array_copy`](../c-1/complex_array_copy.md)
<!-- END GENERATED -->

Creates a complex array of `n` ones.

## Details

- `complex_array_ones(n)` returns the interleaved `Float64Array` of length `2*n` with every value `1 + 0i`; the imaginary slots stay zero without a write.
- A negative `n` traps with the bounds check of the multiplication.

## Examples

### Basic Examples

```ts
Array.from(complex_array_ones(2)); // => [1, 0, 1, 0]
```

## See Also

[complex_array_zeros](complex_array_zeros.md) is the zero form, and [complex_array_fill](../c-1/complex_array_fill.md) fills with one complex value.
