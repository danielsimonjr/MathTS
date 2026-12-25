# complex_atan

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_atan(a: Complex): Complex
```

**See Also:** [`complex_abs`](../c-1/complex_abs.md) · [`complex_abs_squared`](../c-1/complex_abs_squared.md) · [`complex_acos`](../c-1/complex_acos.md) · [`complex_acosh`](../c-1/complex_acosh.md) · [`complex_add`](../c-1/complex_add.md) · [`complex_approx_equals`](../c-1/complex_approx_equals.md) · [`complex_arg`](../c-1/complex_arg.md) · [`complex_asin`](complex_asin.md)
<!-- END GENERATED -->

Complex arc tangent.

## Details

- `complex_atan(a)` returns the inverse tangent of the managed `Complex` value; the real part of the principal result lies in `(-π/2, π/2)`.
- The branch cuts run along the imaginary axis at `±i`.

## Examples

### Basic Examples

```ts
const z = wasm.complex_atan(wasm.complex_from_imag(2));
wasm.complex_to_polar(z); // => [1.6640728170592431, 2.805185874871669]
```

## See Also

[complex_atanh](complex_atanh.md) is the hyperbolic counterpart, and [atan_f64](../a-2/atan_f64.md) is the real kernel.
