# complex_array_copy

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-array.ts)

**Surfaces:** package root

**Usage**

```ts
complex_array_copy(src: Float64Array, dst: Float64Array): void
```

**See Also:** [`complex_array_abs`](complex_array_abs.md) · [`complex_array_abs_squared`](complex_array_abs_squared.md) · [`complex_array_add`](complex_array_add.md) · [`complex_array_add_inplace`](complex_array_add_inplace.md) · [`complex_array_arg`](complex_array_arg.md) · [`complex_array_conj`](complex_array_conj.md) · [`complex_array_conj_inplace`](complex_array_conj_inplace.md) · [`complex_array_div`](complex_array_div.md)
<!-- END GENERATED -->

Copies one complex array into another.

## Details

- `complex_array_copy(src, dst)` copies the interleaved slots to the shorter length; a longer `dst` keeps its tail.
- The copy is one pass of scalar moves, and the call allocates nothing on the stub heap.

## Examples

### Basic Examples

```ts
const dst = complex_array_zeros(2);
complex_array_copy(complex_array_fill(2, 3, -4), dst);
Array.from(dst); // => [3, -4, 3, -4]
```

## See Also

[complex_array_zeros](../c-2/complex_array_zeros.md) prepares the destination, and [array_copy](../a-1/array_copy.md) copies a real array.
