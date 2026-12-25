# complex_approx_equals

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_approx_equals(a: Complex, b: Complex, tolerance: f64): bool
```

**See Also:** [`complex_abs`](complex_abs.md) · [`complex_abs_squared`](complex_abs_squared.md) · [`complex_acos`](complex_acos.md) · [`complex_acosh`](complex_acosh.md) · [`complex_add`](complex_add.md) · [`complex_arg`](complex_arg.md) · [`complex_asin`](../c-2/complex_asin.md) · [`complex_asinh`](../c-2/complex_asinh.md)
<!-- END GENERATED -->

Approximate equality of two complex values.

## Details

- `complex_approx_equals(a, b, tolerance)` compares both parts against the absolute `tolerance`: every part difference must not exceed it.
- [complex_equals](../c-3/complex_equals.md) is the exact pair of this test.

## Examples

### Basic Examples

```ts
const a = wasm.complexFromPolar(1, 2);
const b = wasm.complexFromPolar(1.000000000001, 2);
wasm.complex_approx_equals(a, b, 1e-12); // => true
```

## See Also

[complex_equals](../c-3/complex_equals.md) compares the parts exactly.
