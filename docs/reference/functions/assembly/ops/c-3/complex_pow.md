# complex_pow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_pow(a: Complex, n: f64): Complex
```

**See Also:** [`complex_abs`](../c-1/complex_abs.md) · [`complex_abs_squared`](../c-1/complex_abs_squared.md) · [`complex_acos`](../c-1/complex_acos.md) · [`complex_acosh`](../c-1/complex_acosh.md) · [`complex_add`](../c-1/complex_add.md) · [`complex_approx_equals`](../c-1/complex_approx_equals.md) · [`complex_arg`](../c-1/complex_arg.md) · [`complex_asin`](../c-2/complex_asin.md)
<!-- END GENERATED -->

Raises a complex value to a real power.

## Details

- `complex_pow(a, n)` computes `a^n` for the managed `Complex` reference `a` and a real exponent `n`.
- The kernel computes through the polar form, so the magnitude rises with `|a|^n` and the phase multiplies by `n`.

## Examples

### Basic Examples

```ts
const z = wasm.complex_pow(wasm.complexFromPolar(1, Math.atan2(2, 1)), 3);
wasm.complex_to_polar(z); // => [1, -2.9617391537973154]
```

## See Also

[complex_cpow](complex_cpow.md) takes a complex exponent, and [pow_f64](../n-v/pow_f64.md) is the real kernel.
