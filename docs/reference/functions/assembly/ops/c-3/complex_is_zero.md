# complex_is_zero

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_is_zero(a: Complex): bool
```

**See Also:** [`complex_abs`](../c-1/complex_abs.md) · [`complex_abs_squared`](../c-1/complex_abs_squared.md) · [`complex_acos`](../c-1/complex_acos.md) · [`complex_acosh`](../c-1/complex_acosh.md) · [`complex_add`](../c-1/complex_add.md) · [`complex_approx_equals`](../c-1/complex_approx_equals.md) · [`complex_arg`](../c-1/complex_arg.md) · [`complex_asin`](../c-2/complex_asin.md)
<!-- END GENERATED -->

Whether both parts of a complex value are zero.

## Details

- `complex_is_zero(a)` returns `true` when both parts are exactly zero.
- One tiny part breaks the test; use [complex_approx_equals](../c-1/complex_approx_equals.md) against a zero value for a tolerance test.

## Examples

### Basic Examples

```ts
const z = wasm.complexFromPolar(0, 0);
wasm.complex_is_zero(z); // => true
```

## See Also

[complex_is_real](complex_is_real.md) and [complex_is_imaginary](complex_is_imaginary.md) test one part alone.
