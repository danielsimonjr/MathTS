# complex_asinh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_asinh(a: Complex): Complex
```

**See Also:** [`complex_abs`](../c-1/complex_abs.md) · [`complex_abs_squared`](../c-1/complex_abs_squared.md) · [`complex_acos`](../c-1/complex_acos.md) · [`complex_acosh`](../c-1/complex_acosh.md) · [`complex_add`](../c-1/complex_add.md) · [`complex_approx_equals`](../c-1/complex_approx_equals.md) · [`complex_arg`](../c-1/complex_arg.md) · [`complex_asin`](complex_asin.md)
<!-- END GENERATED -->

Complex inverse hyperbolic sine.

## Details

- `complex_asinh(a)` returns the inverse `sinh` of the managed `Complex` value; the principal result follows the log form `log(a + sqrt(a*a + 1))`.
- The purely imaginary input `i` gives the purely imaginary result `π/2 * i`.

## Examples

### Basic Examples

```ts
const z = wasm.complex_asinh(wasm.complex_from_imag(1));
wasm.complex_to_polar(z); // => [1.5707963267948966, 1.5707963267948966]
```

## See Also

[complex_sinh](../c-3/complex_sinh.md) is the forward step, and [asinh_f64](../a-2/asinh_f64.md) is the real kernel.
