# complex_is_nan

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_is_nan(a: Complex): bool
```

**See Also:** [`complex_abs`](../c-1/complex_abs.md) · [`complex_abs_squared`](../c-1/complex_abs_squared.md) · [`complex_acos`](../c-1/complex_acos.md) · [`complex_acosh`](../c-1/complex_acosh.md) · [`complex_add`](../c-1/complex_add.md) · [`complex_approx_equals`](../c-1/complex_approx_equals.md) · [`complex_arg`](../c-1/complex_arg.md) · [`complex_asin`](../c-2/complex_asin.md)
<!-- END GENERATED -->

Whether one part of a complex value is `NaN`.

## Details

- `complex_is_nan(a)` returns `true` when either part is the `NaN` bit pattern.
- [complex_is_finite](complex_is_finite.md) also rejects the infinities; this test accepts them.

## Examples

### Basic Examples

```ts
const bad = wasm.complexFromPolar(NaN, 0);
wasm.complex_is_nan(bad); // => true
```

## See Also

[complex_is_finite](complex_is_finite.md) rejects the infinities as well.
