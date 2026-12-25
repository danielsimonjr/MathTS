# complex_is_imaginary

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_is_imaginary(a: Complex): bool
```

**See Also:** [`complex_abs`](../c-1/complex_abs.md) · [`complex_abs_squared`](../c-1/complex_abs_squared.md) · [`complex_acos`](../c-1/complex_acos.md) · [`complex_acosh`](../c-1/complex_acosh.md) · [`complex_add`](../c-1/complex_add.md) · [`complex_approx_equals`](../c-1/complex_approx_equals.md) · [`complex_arg`](../c-1/complex_arg.md) · [`complex_asin`](../c-2/complex_asin.md)
<!-- END GENERATED -->

Whether the real part of a complex value is zero.

## Details

- `complex_is_imaginary(a)` returns `true` when the real part is exactly zero, whatever the imaginary part holds.
- The negative-zero real part also counts as zero, so this test never misreads a small real residual as a real part.

## Examples

### Basic Examples

```ts
const z = wasm.complex_from_imag(2);
wasm.complex_is_imaginary(z); // => true
```

## See Also

[complex_is_real](complex_is_real.md) is the mirror test, and [complex_is_zero](complex_is_zero.md) requires both parts to vanish.
