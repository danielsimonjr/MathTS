# complex_mul

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_mul(a: Complex, b: Complex): Complex
```

**See Also:** [`complex_abs`](../c-1/complex_abs.md) · [`complex_abs_squared`](../c-1/complex_abs_squared.md) · [`complex_acos`](../c-1/complex_acos.md) · [`complex_acosh`](../c-1/complex_acosh.md) · [`complex_add`](../c-1/complex_add.md) · [`complex_approx_equals`](../c-1/complex_approx_equals.md) · [`complex_arg`](../c-1/complex_arg.md) · [`complex_asin`](../c-2/complex_asin.md)
<!-- END GENERATED -->

Multiplies two complex values.

## Details

- `complex_mul(a, b)` computes the product `(re*re' - im*im') + (re*im' + im*re')*i` for the managed `Complex` references.
- The product adds the phases: `arg(a*b) = arg(a) + arg(b)` on the principal branch.

## Examples

### Basic Examples

```ts
const z = wasm.complex_mul(
  wasm.complexFromPolar(1, Math.atan2(1, 1)),
  wasm.complexFromPolar(1, Math.atan2(1, 1))
);
wasm.complex_to_polar(z); // => [1, 1.5707963267948963]
```

## See Also

[complex_div](complex_div.md) is the inverse step, and [complex_array_mul](../c-2/complex_array_mul.md) multiplies arrays element-wise.
