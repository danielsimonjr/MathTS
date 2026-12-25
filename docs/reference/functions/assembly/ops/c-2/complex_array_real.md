# complex_array_real

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-array.ts)

**Surfaces:** package root

**Usage**

```ts
complex_array_real(a: Float64Array, result: Float64Array): void
```

**See Also:** [`complex_array_abs`](../c-1/complex_array_abs.md) · [`complex_array_abs_squared`](../c-1/complex_array_abs_squared.md) · [`complex_array_add`](../c-1/complex_array_add.md) · [`complex_array_add_inplace`](../c-1/complex_array_add_inplace.md) · [`complex_array_arg`](../c-1/complex_array_arg.md) · [`complex_array_conj`](../c-1/complex_array_conj.md) · [`complex_array_conj_inplace`](../c-1/complex_array_conj_inplace.md) · [`complex_array_copy`](../c-1/complex_array_copy.md)
<!-- END GENERATED -->

Extracts the real parts of a complex array.

## Details

- `complex_array_real(a, result)` copies every even slot `data[2*i]` into `result[i]`, so `result` needs `a.length / 2` elements.
- The extraction is a strided read; the imaginary slots stay untouched.

## Examples

### Basic Examples

```ts
const r = new Float64Array(2);
complex_array_real(complex_array_fill(2, 3, -4), r);
Array.from(r); // => [3, 3]
```

## See Also

[complex_array_imag](complex_array_imag.md) extracts the imaginary parts, and [complex_array_get_re](../c-1/complex_array_get_re.md) reads one part.
