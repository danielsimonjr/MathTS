# complex_array_set

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-array.ts)

**Surfaces:** package root

**Usage**

```ts
complex_array_set(data: Float64Array, index: i32, value: Complex): void
```

**See Also:** [`complex_array_abs`](../c-1/complex_array_abs.md) · [`complex_array_abs_squared`](../c-1/complex_array_abs_squared.md) · [`complex_array_add`](../c-1/complex_array_add.md) · [`complex_array_add_inplace`](../c-1/complex_array_add_inplace.md) · [`complex_array_arg`](../c-1/complex_array_arg.md) · [`complex_array_conj`](../c-1/complex_array_conj.md) · [`complex_array_conj_inplace`](../c-1/complex_array_conj_inplace.md) · [`complex_array_copy`](../c-1/complex_array_copy.md)
<!-- END GENERATED -->

Writes one complex element from a managed value.

## Details

- `complex_array_set(data, index, value)` stores the parts of the managed `Complex` reference `value` at the interleaved slot `index`.
- An `index` outside `data.length / 2` traps with the bounds check.
- [complex_array_set_parts](complex_array_set_parts.md) writes the same slot from two numbers.

## Examples

### Basic Examples

```ts
const d = complex_array_zeros(2);
complex_array_set(d, 1, wasm.complex_from_real(7));
Array.from(d); // => [0, 0, 7, 0]
```

## See Also

[complex_array_get](../c-1/complex_array_get.md) reads the same slot, and [complex_array_set_parts](complex_array_set_parts.md) writes from two numbers.
