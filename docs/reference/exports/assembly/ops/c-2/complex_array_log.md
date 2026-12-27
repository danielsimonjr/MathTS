# complex_array_log

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-array.ts)

**Surfaces:** package root

**Usage**

```ts
complex_array_log(a: Float64Array, result: Float64Array): void
```

**See Also:** [`complex_array_abs`](../c-1/complex_array_abs.md) · [`complex_array_abs_squared`](../c-1/complex_array_abs_squared.md) · [`complex_array_add`](../c-1/complex_array_add.md) · [`complex_array_add_inplace`](../c-1/complex_array_add_inplace.md) · [`complex_array_arg`](../c-1/complex_array_arg.md) · [`complex_array_conj`](../c-1/complex_array_conj.md) · [`complex_array_conj_inplace`](../c-1/complex_array_conj_inplace.md) · [`complex_array_copy`](../c-1/complex_array_copy.md)
<!-- END GENERATED -->

Complex natural logarithm of every element.

## Details

- `complex_array_log(a, result)` stores `log(|z|) + arg(z)*i` for each interleaved pair, so the principal branch carries into the imaginary part, which lies in `(-π, π]`.
- The kernel truncates to the shorter buffer, and a zero pair gives `-Infinity` in the real slot.

## Examples

### Basic Examples

```ts
const r = complex_array_zeros(2);
complex_array_log(complex_array_fill(2, 3, -4), r);
Array.from(r); // => [1.6094379124341003, -0.9272952180016122, 1.6094379124341003, -0.9272952180016122]
```

## See Also

[complex_array_exp](../c-1/complex_array_exp.md) inverts it, and [complex_log](../c-3/complex_log.md) computes one managed value.
