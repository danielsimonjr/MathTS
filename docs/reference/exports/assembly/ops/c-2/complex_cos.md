# complex_cos

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_cos(a: Complex): Complex
```

**See Also:** [`complex_abs`](../c-1/complex_abs.md) · [`complex_abs_squared`](../c-1/complex_abs_squared.md) · [`complex_acos`](../c-1/complex_acos.md) · [`complex_acosh`](../c-1/complex_acosh.md) · [`complex_add`](../c-1/complex_add.md) · [`complex_approx_equals`](../c-1/complex_approx_equals.md) · [`complex_arg`](../c-1/complex_arg.md) · [`complex_asin`](complex_asin.md)
<!-- END GENERATED -->

Complex cosine.

## Details

- `complex_cos(a)` returns the cosine of the managed `Complex` value, from the standard identity `cos(x + iy) = cos(x)*cosh(y) - i*sin(x)*sinh(y)`.
- On the real axis the kernel matches the real `cos` step.

## Examples

### Basic Examples

```ts
const z = wasm.complex_cos(wasm.complex_from_imag(1));
wasm.complex_to_polar(z); // => [1.543080634815244, 0]
```

## See Also

[complex_sin](../c-3/complex_sin.md) is the companion kernel, and [cosh_f64](../c-4/cosh_f64.md) is the real hyperbolic kernel.
