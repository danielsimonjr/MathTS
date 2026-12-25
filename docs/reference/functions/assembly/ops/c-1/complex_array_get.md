# complex_array_get

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-array.ts)

**Surfaces:** package root

**Usage**

```ts
complex_array_get(data: Float64Array, index: i32): Complex
```

**See Also:** [`complex_array_abs`](complex_array_abs.md) · [`complex_array_abs_squared`](complex_array_abs_squared.md) · [`complex_array_add`](complex_array_add.md) · [`complex_array_add_inplace`](complex_array_add_inplace.md) · [`complex_array_arg`](complex_array_arg.md) · [`complex_array_conj`](complex_array_conj.md) · [`complex_array_conj_inplace`](complex_array_conj_inplace.md) · [`complex_array_copy`](complex_array_copy.md)
<!-- END GENERATED -->

Reads one complex element as a managed value.

## Details

- `complex_array_get(data, index)` returns the managed `Complex` reference at the interleaved slot `index`; the real part sits at `2*index` and the imaginary part at `2*index + 1`.
- An `index` outside `data.length / 2` traps with the bounds check.
- [complex_array_get_re](complex_array_get_re.md) and [complex_array_get_im](complex_array_get_im.md) read one part as a plain number.

## Examples

### Basic Examples

```ts
const d = complex_array_fill(2, 3, -4);
Array.from(wasm.complex_to_polar(complex_array_get(d, 0))); // => [5, -0.9272952180016122]
```

## See Also

[complex_array_set](../c-2/complex_array_set.md) writes the same slot, and [complex_array_length](../c-2/complex_array_length.md) gives the element count.
