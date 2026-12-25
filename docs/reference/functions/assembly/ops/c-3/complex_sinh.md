# complex_sinh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_sinh(a: Complex): Complex
```

**See Also:** [`complex_abs`](../c-1/complex_abs.md) · [`complex_abs_squared`](../c-1/complex_abs_squared.md) · [`complex_acos`](../c-1/complex_acos.md) · [`complex_acosh`](../c-1/complex_acosh.md) · [`complex_add`](../c-1/complex_add.md) · [`complex_approx_equals`](../c-1/complex_approx_equals.md) · [`complex_arg`](../c-1/complex_arg.md) · [`complex_asin`](../c-2/complex_asin.md)
<!-- END GENERATED -->

Complex hyperbolic sine.

## Details

- `complex_sinh(a)` returns the hyperbolic sine of the managed `Complex` value; `sinh(iy) = sin(y)*i` stays imaginary, and on the real axis it matches the real kernel.
- The identity follows the exp form of the source class.

## Examples

### Basic Examples

```ts
const z = wasm.complex_sinh(wasm.complex_from_imag(1));
wasm.complex_to_polar(z); // => [0.8414709848078965, 1.5707963267948966]
```

## See Also

[complex_cosh](complex_cosh.md) is the companion kernel, and [sinh_f64](../n-v/sinh_f64.md) is the real kernel.
