# complex_asin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_asin(a: Complex): Complex
```

**See Also:** [`complex_abs`](../c-1/complex_abs.md) · [`complex_abs_squared`](../c-1/complex_abs_squared.md) · [`complex_acos`](../c-1/complex_acos.md) · [`complex_acosh`](../c-1/complex_acosh.md) · [`complex_add`](../c-1/complex_add.md) · [`complex_approx_equals`](../c-1/complex_approx_equals.md) · [`complex_arg`](../c-1/complex_arg.md) · [`complex_asinh`](complex_asinh.md)
<!-- END GENERATED -->

Complex arc sine.

## Details

- `complex_asin(a)` returns the inverse sine of the managed `Complex` value; the real part of the principal result lies in `[-π/2, π/2]`.
- A real argument above `1` keeps a real `π/2` part and an imaginary remainder.

## Examples

### Basic Examples

```ts
const z = wasm.complex_asin(wasm.complex_from_real(2));
wasm.complex_to_polar(z); // => [2.049824188203704, 0.6977218424926478]
```

## See Also

[complex_acos](../c-1/complex_acos.md) complements it on the real axis, and [asin_f64](../a-2/asin_f64.md) is the real kernel.
