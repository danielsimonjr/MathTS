# complex_sin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_sin(a: Complex): Complex
```

**See Also:** [`complex_abs`](../c-1/complex_abs.md) · [`complex_abs_squared`](../c-1/complex_abs_squared.md) · [`complex_acos`](../c-1/complex_acos.md) · [`complex_acosh`](../c-1/complex_acosh.md) · [`complex_add`](../c-1/complex_add.md) · [`complex_approx_equals`](../c-1/complex_approx_equals.md) · [`complex_arg`](../c-1/complex_arg.md) · [`complex_asin`](../c-2/complex_asin.md)
<!-- END GENERATED -->

Complex sine.

## Details

- `complex_sin(a)` returns the sine of the managed `Complex` value, from the identity `sin(x + iy) = sin(x)*cosh(y) + i*cos(x)*sinh(y)`.
- On the real axis the kernel matches the real `sin` step.

## Examples

### Basic Examples

```ts
const z = wasm.complex_sin(wasm.complex_from_imag(1));
wasm.complex_to_polar(z); // => [1.1752011936438016, 1.5707963267948966]
```

## See Also

[complex_cos](../c-2/complex_cos.md) is the companion kernel, and [sinh_f64](../n-v/sinh_f64.md) is the real hyperbolic kernel.
