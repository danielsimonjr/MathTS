# complex_add

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_add(a: Complex, b: Complex): Complex
```

**See Also:** [`complex_abs`](complex_abs.md) · [`complex_abs_squared`](complex_abs_squared.md) · [`complex_acos`](complex_acos.md) · [`complex_acosh`](complex_acosh.md) · [`complex_approx_equals`](complex_approx_equals.md) · [`complex_arg`](complex_arg.md) · [`complex_asin`](../c-2/complex_asin.md) · [`complex_asinh`](../c-2/complex_asinh.md)
<!-- END GENERATED -->

Adds two complex values.

## Details

- `complex_add(a, b)` adds the parts: `re + re`, `im + im`; both operands are managed `Complex` references.
- Pass the results on to further kernels; each call allocates one result on the stub heap, and the JS entry releases it after the call.

## Examples

### Basic Examples

```ts
const z = wasm.complex_add(wasm.complexFromPolar(1, 0), wasm.complex_from_imag(2));
wasm.complex_to_polar(z); // => [2.23606797749979, 1.1071487177940904]
```

## See Also

[complex_sub](../c-4/complex_sub.md) is the inverse step, and [complex_array_add](complex_array_add.md) adds element-wise arrays.
