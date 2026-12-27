# complex_tanh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_tanh(a: Complex): Complex
```

**See Also:** [`complex_abs`](../c-1/complex_abs.md) · [`complex_abs_squared`](../c-1/complex_abs_squared.md) · [`complex_acos`](../c-1/complex_acos.md) · [`complex_acosh`](../c-1/complex_acosh.md) · [`complex_add`](../c-1/complex_add.md) · [`complex_approx_equals`](../c-1/complex_approx_equals.md) · [`complex_arg`](../c-1/complex_arg.md) · [`complex_asin`](../c-2/complex_asin.md)
<!-- END GENERATED -->

Complex hyperbolic tangent.

## Details

- `complex_tanh(a)` returns the hyperbolic tangent of the managed `Complex` value; `tanh(iy) = tan(y)*i` stays imaginary.
- Large real parts converge the value to `1`, and the poles sit on the imaginary axis.

## Examples

### Basic Examples

```ts
const z = wasm.complex_tanh(wasm.complex_from_imag(1));
wasm.complex_to_polar(z); // => [1.557407724654902, 1.5707963267948966]
```

## See Also

[complex_atanh](../c-2/complex_atanh.md) inverses it, and [tanh_f64](../n-v/tanh_f64.md) is the real kernel.
