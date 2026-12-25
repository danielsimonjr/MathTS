# complex_from_imag

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_from_imag(im: f64): Complex
```

**See Also:** [`complex_abs`](../c-1/complex_abs.md) · [`complex_abs_squared`](../c-1/complex_abs_squared.md) · [`complex_acos`](../c-1/complex_acos.md) · [`complex_acosh`](../c-1/complex_acosh.md) · [`complex_add`](../c-1/complex_add.md) · [`complex_approx_equals`](../c-1/complex_approx_equals.md) · [`complex_arg`](../c-1/complex_arg.md) · [`complex_asin`](../c-2/complex_asin.md)
<!-- END GENERATED -->

Builds a complex value with a real part of zero.

## Details

- `complex_from_imag(im)` returns the managed `Complex` value `0 + im*i`, the unit of the imaginary axis.
- The managed `Complex` values of the assembly kernels are class references; this builder and [complex_from_real](complex_from_real.md) are the cheapest way to construct one.

## Examples

### Basic Examples

```ts
const z = wasm.complex_from_imag(1);
wasm.complex_to_polar(z); // => [1, 1.5707963267948966]
```

## See Also

[complex_from_real](complex_from_real.md) builds the axis value of the real part, and [complex_to_polar](../c-4/complex_to_polar.md) reads a value back.
