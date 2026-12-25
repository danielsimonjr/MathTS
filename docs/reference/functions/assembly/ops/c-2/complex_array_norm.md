# complex_array_norm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-array.ts)

**Surfaces:** package root

**Usage**

```ts
complex_array_norm(a: Float64Array): f64
```

**See Also:** [`complex_array_abs`](../c-1/complex_array_abs.md) · [`complex_array_abs_squared`](../c-1/complex_array_abs_squared.md) · [`complex_array_add`](../c-1/complex_array_add.md) · [`complex_array_add_inplace`](../c-1/complex_array_add_inplace.md) · [`complex_array_arg`](../c-1/complex_array_arg.md) · [`complex_array_conj`](../c-1/complex_array_conj.md) · [`complex_array_conj_inplace`](../c-1/complex_array_conj_inplace.md) · [`complex_array_copy`](../c-1/complex_array_copy.md)
<!-- END GENERATED -->

Euclidean norm of a complex array.

## Details

- `complex_array_norm(a)` returns `sqrt(sum(re² + im²))` over the interleaved buffer.
- An empty buffer gives `0`, and the plain sum keeps less accuracy than a compensated reduction.

## Examples

### Basic Examples

```ts
complex_array_norm(complex_array_fill(2, 3, -4)); // => 7.0710678118654755
```

## See Also

[complex_array_abs](../c-1/complex_array_abs.md) gives each magnitude, and [array_norm](../a-2/array_norm.md) is the real-array kernel.
