# complex_axpby

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_axpby(alpha: Complex, a: Complex, beta: Complex, b: Complex): Complex
```

**See Also:** [`complex_abs`](../c-1/complex_abs.md) · [`complex_abs_squared`](../c-1/complex_abs_squared.md) · [`complex_acos`](../c-1/complex_acos.md) · [`complex_acosh`](../c-1/complex_acosh.md) · [`complex_add`](../c-1/complex_add.md) · [`complex_approx_equals`](../c-1/complex_approx_equals.md) · [`complex_arg`](../c-1/complex_arg.md) · [`complex_asin`](complex_asin.md)
<!-- END GENERATED -->

Linear combination of two complex values.

## Details

- `complex_axpby(alpha, a, beta, b)` computes `alpha * a + beta * b`, with all four operands managed `Complex` references and `alpha`, `beta` complex scales.
- The name follows the BLAS `axpby` primitive, and the result is a fresh managed reference.

## Examples

### Basic Examples

```ts
const z = wasm.complex_axpby(
  wasm.complex_from_real(2),
  wasm.complexFromPolar(1, 0),
  wasm.complex_from_imag(-1),
  wasm.complex_from_imag(4)
);
wasm.complex_to_polar(z); // => [6, 0]
```

## See Also

[complex_add](../c-1/complex_add.md) combines the values with unit scales.
