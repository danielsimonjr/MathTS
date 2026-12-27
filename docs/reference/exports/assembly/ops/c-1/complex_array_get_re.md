# complex_array_get_re

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-array.ts)

**Surfaces:** package root

**Usage**

```ts
complex_array_get_re(data: Float64Array, index: i32): f64
```

**See Also:** [`complex_array_abs`](complex_array_abs.md) · [`complex_array_abs_squared`](complex_array_abs_squared.md) · [`complex_array_add`](complex_array_add.md) · [`complex_array_add_inplace`](complex_array_add_inplace.md) · [`complex_array_arg`](complex_array_arg.md) · [`complex_array_conj`](complex_array_conj.md) · [`complex_array_conj_inplace`](complex_array_conj_inplace.md) · [`complex_array_copy`](complex_array_copy.md)
<!-- END GENERATED -->

Reads the real part of one complex element.

## Details

- `complex_array_get_re(data, index)` returns `data[2*index]`, the real part of the interleaved slot.
- An `index` outside `data.length / 2` traps with the bounds check.

## Examples

### Basic Examples

```ts
const d = complex_array_fill(2, 3, -4);
complex_array_get_re(d, 0); // => 3
```

## See Also

[complex_array_get_im](complex_array_get_im.md) reads the imaginary part, and [complex_array_real](../c-2/complex_array_real.md) extracts every real part at once.
