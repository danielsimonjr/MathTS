# complex_cosh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_cosh(a: Complex): Complex
```

**See Also:** [`complex_abs`](../c-1/complex_abs.md) · [`complex_abs_squared`](../c-1/complex_abs_squared.md) · [`complex_acos`](../c-1/complex_acos.md) · [`complex_acosh`](../c-1/complex_acosh.md) · [`complex_add`](../c-1/complex_add.md) · [`complex_approx_equals`](../c-1/complex_approx_equals.md) · [`complex_arg`](../c-1/complex_arg.md) · [`complex_asin`](../c-2/complex_asin.md)
<!-- END GENERATED -->

Complex hyperbolic cosine.

## Details

- `complex_cosh(a)` returns the hyperbolic cosine of the managed `Complex` value; on the real axis it matches the real kernel, and `cosh(iy) = cos(y)` stays real.
- `cosh(0)` gives exactly `1`.

## Examples

### Basic Examples

```ts
const z = wasm.complex_cosh(wasm.complex_from_real(0));
wasm.complex_to_polar(z); // => [1, 0]
```

## See Also

[complex_sinh](complex_sinh.md) is the companion kernel, and [cosh_f64](../c-4/cosh_f64.md) is the real kernel.
