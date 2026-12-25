# complex_cpow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_cpow(a: Complex, b: Complex): Complex
```

**See Also:** [`complex_abs`](../c-1/complex_abs.md) · [`complex_abs_squared`](../c-1/complex_abs_squared.md) · [`complex_acos`](../c-1/complex_acos.md) · [`complex_acosh`](../c-1/complex_acosh.md) · [`complex_add`](../c-1/complex_add.md) · [`complex_approx_equals`](../c-1/complex_approx_equals.md) · [`complex_arg`](../c-1/complex_arg.md) · [`complex_asin`](../c-2/complex_asin.md)
<!-- END GENERATED -->

Complex-to-complex power.

## Details

- `complex_cpow(a, b)` computes `a^b` through the principal branch `exp(b * log(a))`; both operands are managed `Complex` references.
- The branch cut of `log` along the negative real axis carries into the result, and `a = 0` gives the value the formula produces, not a special `0^0` case.

## Examples

### Basic Examples

```ts
const z = wasm.complex_cpow(wasm.complex_from_real(2), wasm.complex_from_real(2));
wasm.complex_to_polar(z); // => [4, 0]
```

## See Also

[complex_pow](complex_pow.md) takes a real exponent, and [complex_log](complex_log.md) builds the same product.
