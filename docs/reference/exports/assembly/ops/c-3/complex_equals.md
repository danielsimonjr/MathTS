# complex_equals

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_equals(a: Complex, b: Complex): bool
```

**See Also:** [`complex_abs`](../c-1/complex_abs.md) · [`complex_abs_squared`](../c-1/complex_abs_squared.md) · [`complex_acos`](../c-1/complex_acos.md) · [`complex_acosh`](../c-1/complex_acosh.md) · [`complex_add`](../c-1/complex_add.md) · [`complex_approx_equals`](../c-1/complex_approx_equals.md) · [`complex_arg`](../c-1/complex_arg.md) · [`complex_asin`](../c-2/complex_asin.md)
<!-- END GENERATED -->

Exact equality of two complex values.

## Details

- `complex_equals(a, b)` compares both parts exactly: every bit must agree, including the sign of zero.
- Use [complex_approx_equals](../c-1/complex_approx_equals.md) for a tolerance test of computed values.

## Examples

### Basic Examples

```ts
const a = wasm.complexFromPolar(1, 0);
const b = wasm.complexFromPolar(1, 0);
wasm.complex_equals(a, b); // => true
```

## See Also

[complex_approx_equals](../c-1/complex_approx_equals.md) applies an absolute tolerance instead.
