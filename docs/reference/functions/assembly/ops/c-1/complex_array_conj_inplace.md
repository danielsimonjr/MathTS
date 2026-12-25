# complex_array_conj_inplace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-array.ts)

**Surfaces:** package root

**Usage**

```ts
complex_array_conj_inplace(a: Float64Array): void
```

**See Also:** [`complex_array_abs`](complex_array_abs.md) · [`complex_array_abs_squared`](complex_array_abs_squared.md) · [`complex_array_add`](complex_array_add.md) · [`complex_array_add_inplace`](complex_array_add_inplace.md) · [`complex_array_arg`](complex_array_arg.md) · [`complex_array_conj`](complex_array_conj.md) · [`complex_array_copy`](complex_array_copy.md) · [`complex_array_div`](complex_array_div.md)
<!-- END GENERATED -->

Conjugates a complex array in place.

## Details

- `complex_array_conj_inplace(a)` negates every imaginary slot of the interleaved buffer; the real slots stay.
- One pass touches no auxiliary buffer.

## Examples

### Basic Examples

```ts
const a = complex_array_fill(2, 3, -4);
complex_array_conj_inplace(a);
Array.from(a); // => [3, 4, 3, 4]
```

## See Also

[complex_array_conj](complex_array_conj.md) writes to a separate result.
