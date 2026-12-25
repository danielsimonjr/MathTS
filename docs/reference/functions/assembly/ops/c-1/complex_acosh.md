# complex_acosh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_acosh(a: Complex): Complex
```

**See Also:** [`complex_abs`](complex_abs.md) · [`complex_abs_squared`](complex_abs_squared.md) · [`complex_acos`](complex_acos.md) · [`complex_add`](complex_add.md) · [`complex_approx_equals`](complex_approx_equals.md) · [`complex_arg`](complex_arg.md) · [`complex_asin`](../c-2/complex_asin.md) · [`complex_asinh`](../c-2/complex_asinh.md)
<!-- END GENERATED -->

Complex inverse hyperbolic cosine.

## Details

- `complex_acosh(a)` returns the inverse `cosh` of the managed `Complex` value; the principal result has a non-negative real part and an imaginary part in `(-π, π]`.
- A real argument of `2` gives the real value `1.3169578969248166`.

## Examples

### Basic Examples

```ts
const z = wasm.complex_acosh(wasm.complex_from_real(2));
wasm.complex_to_polar(z); // => [1.3169578969248166, 0]
```

## See Also

[complex_cosh](../c-3/complex_cosh.md) is the forward step, and [acosh_f64](../a-1/acosh_f64.md) is the real kernel.
