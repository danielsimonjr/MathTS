# complex_sub

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_sub(a: Complex, b: Complex): Complex
```

**See Also:** [`complex_abs`](../c-1/complex_abs.md) · [`complex_abs_squared`](../c-1/complex_abs_squared.md) · [`complex_acos`](../c-1/complex_acos.md) · [`complex_acosh`](../c-1/complex_acosh.md) · [`complex_add`](../c-1/complex_add.md) · [`complex_approx_equals`](../c-1/complex_approx_equals.md) · [`complex_arg`](../c-1/complex_arg.md) · [`complex_asin`](../c-2/complex_asin.md)
<!-- END GENERATED -->

Subtracts two complex values.

## Details

- `complex_sub(a, b)` subtracts the parts; both operands are managed `Complex` references.
- [complex_add](../c-1/complex_add.md) is the inverse step, and the result is a fresh managed reference per call.

## Examples

### Basic Examples

```ts
const z = wasm.complex_sub(
  wasm.complexFromPolar(3, Math.atan2(4, 3)),
  wasm.complexFromPolar(Math.hypot(1, 2), Math.atan2(2, 1))
);
wasm.complex_to_polar(z); // => [0.8944271909999159, 0.46364760900080604]
```

## See Also

[complex_add](../c-1/complex_add.md) adds the parts, and [complex_distance](../c-3/complex_distance.md) takes the magnitude of the difference.
