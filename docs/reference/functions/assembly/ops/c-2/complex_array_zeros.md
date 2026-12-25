# complex_array_zeros

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-array.ts)

**Surfaces:** package root

**Usage**

```ts
complex_array_zeros(n: i32): Float64Array
```

**See Also:** [`complex_array_abs`](../c-1/complex_array_abs.md) · [`complex_array_abs_squared`](../c-1/complex_array_abs_squared.md) · [`complex_array_add`](../c-1/complex_array_add.md) · [`complex_array_add_inplace`](../c-1/complex_array_add_inplace.md) · [`complex_array_arg`](../c-1/complex_array_arg.md) · [`complex_array_conj`](../c-1/complex_array_conj.md) · [`complex_array_conj_inplace`](../c-1/complex_array_conj_inplace.md) · [`complex_array_copy`](../c-1/complex_array_copy.md)
<!-- END GENERATED -->

Creates a complex array of `n` zeros.

## Details

- `complex_array_zeros(n)` returns a `Float64Array` of length `2*n`: the interleaved storage `[re0, im0, re1, im1, ...]` of every complex-array kernel of this package.
- A negative `n` traps with the bounds check of the multiplication.

## Examples

### Basic Examples

```ts
Array.from(complex_array_zeros(2)); // => [0, 0, 0, 0]
```

## See Also

[complex_array_ones](complex_array_ones.md) fills with `1` instead, and [complex_array_fill](../c-1/complex_array_fill.md) fills with one complex value.
