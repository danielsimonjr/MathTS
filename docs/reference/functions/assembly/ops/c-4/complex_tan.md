# complex_tan

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_tan(a: Complex): Complex
```

**See Also:** [`complex_abs`](../c-1/complex_abs.md) · [`complex_abs_squared`](../c-1/complex_abs_squared.md) · [`complex_acos`](../c-1/complex_acos.md) · [`complex_acosh`](../c-1/complex_acosh.md) · [`complex_add`](../c-1/complex_add.md) · [`complex_approx_equals`](../c-1/complex_approx_equals.md) · [`complex_arg`](../c-1/complex_arg.md) · [`complex_asin`](../c-2/complex_asin.md)
<!-- END GENERATED -->

Complex tangent.

## Details

- `complex_tan(a)` returns the tangent of the managed `Complex` value; on the imaginary axis it stays imaginary, `tan(iy) = tanh(y)*i`.
- The poles sit on the real axis at `π/2 + kπ`.

## Examples

### Basic Examples

```ts
const z = wasm.complex_tan(wasm.complex_from_imag(1));
wasm.complex_to_polar(z); // => [0.7615941559557649, 1.5707963267948966]
```

## See Also

[complex_atan](../c-2/complex_atan.md) inverts it, and [tanh_f64](../n-v/tanh_f64.md) is the real hyperbolic kernel.
