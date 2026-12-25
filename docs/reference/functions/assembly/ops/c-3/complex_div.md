# complex_div

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_div(a: Complex, b: Complex): Complex
```

**See Also:** [`complex_abs`](../c-1/complex_abs.md) · [`complex_abs_squared`](../c-1/complex_abs_squared.md) · [`complex_acos`](../c-1/complex_acos.md) · [`complex_acosh`](../c-1/complex_acosh.md) · [`complex_add`](../c-1/complex_add.md) · [`complex_approx_equals`](../c-1/complex_approx_equals.md) · [`complex_arg`](../c-1/complex_arg.md) · [`complex_asin`](../c-2/complex_asin.md)
<!-- END GENERATED -->

Divides two complex values.

## Details

- `complex_div(a, b)` computes the quotient through the conjugate of `b`, so the parts round once per step.
- A zero divisor follows the IEEE rules of each part step; the kernel never traps.

## Examples

### Basic Examples

```ts
const z = wasm.complex_div(wasm.complexFromPolar(5, Math.atan2(4, 3)), wasm.complex_from_real(1));
wasm.complex_to_polar(z); // => [5, 0.9272952180016122]
```

## See Also

[complex_mul](complex_mul.md) is the inverse step, and [complex_reciprocal](complex_reciprocal.md) divides by one.
