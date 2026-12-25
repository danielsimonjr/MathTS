# complex_atanh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_atanh(a: Complex): Complex
```

**See Also:** [`complex_abs`](../c-1/complex_abs.md) · [`complex_abs_squared`](../c-1/complex_abs_squared.md) · [`complex_acos`](../c-1/complex_acos.md) · [`complex_acosh`](../c-1/complex_acosh.md) · [`complex_add`](../c-1/complex_add.md) · [`complex_approx_equals`](../c-1/complex_approx_equals.md) · [`complex_arg`](../c-1/complex_arg.md) · [`complex_asin`](complex_asin.md)
<!-- END GENERATED -->

Complex inverse hyperbolic tangent.

## Details

- `complex_atanh(a)` returns the inverse `tanh` of the managed `Complex` value, in the closed form `0.5 * log((1 + a)/(1 - a))`.
- The purely imaginary input `2i` gives the purely imaginary result `1.1071487177940904 * i`.

## Examples

### Basic Examples

```ts
const z = wasm.complex_atanh(wasm.complex_from_imag(2));
wasm.complex_to_polar(z); // => [1.1071487177940904, 1.5707963267948966]
```

## See Also

[complex_tanh](../c-4/complex_tanh.md) is the forward step, and [atanh_f64](../a-2/atanh_f64.md) is the real kernel.
