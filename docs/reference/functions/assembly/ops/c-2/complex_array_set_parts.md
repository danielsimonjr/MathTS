# complex_array_set_parts

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-array.ts)

**Surfaces:** package root

**Usage**

```ts
complex_array_set_parts(data: Float64Array, index: i32, re: f64, im: f64): void
```

**See Also:** [`complex_array_abs`](../c-1/complex_array_abs.md) · [`complex_array_abs_squared`](../c-1/complex_array_abs_squared.md) · [`complex_array_add`](../c-1/complex_array_add.md) · [`complex_array_add_inplace`](../c-1/complex_array_add_inplace.md) · [`complex_array_arg`](../c-1/complex_array_arg.md) · [`complex_array_conj`](../c-1/complex_array_conj.md) · [`complex_array_conj_inplace`](../c-1/complex_array_conj_inplace.md) · [`complex_array_copy`](../c-1/complex_array_copy.md)
<!-- END GENERATED -->

Writes one complex element from two numbers.

## Details

- `complex_array_set_parts(data, index, re, im)` stores `re` at `data[2*index]` and `im` at `data[2*index + 1]`.
- An `index` outside `data.length / 2` traps with the bounds check.

## Examples

### Basic Examples

```ts
const d = complex_array_zeros(2);
complex_array_set_parts(d, 1, 7, 8);
Array.from(d); // => [0, 0, 7, 8]
```

## See Also

[complex_array_set](complex_array_set.md) writes the same slot from a managed value, and [complex_array_get_re](../c-1/complex_array_get_re.md) reads one part back.
