# complex_is_finite

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_is_finite(a: Complex): bool
```

**See Also:** [`complex_abs`](../c-1/complex_abs.md) · [`complex_abs_squared`](../c-1/complex_abs_squared.md) · [`complex_acos`](../c-1/complex_acos.md) · [`complex_acosh`](../c-1/complex_acosh.md) · [`complex_add`](../c-1/complex_add.md) · [`complex_approx_equals`](../c-1/complex_approx_equals.md) · [`complex_arg`](../c-1/complex_arg.md) · [`complex_asin`](../c-2/complex_asin.md)
<!-- END GENERATED -->

Whether both parts of a complex value are finite.

## Details

- `complex_is_finite(a)` returns `true` when neither part is `NaN` or infinite; one bad part makes the value bad.
- [complex_is_nan](complex_is_nan.md) reports `NaN` alone, and an infinite part also fails this test.

## Examples

### Basic Examples

```ts
const ok = wasm.complexFromPolar(1, Math.atan2(2, 1));
wasm.complex_is_finite(ok); // => true
```

### Scope

```ts
const bad = wasm.complexFromPolar(NaN, 0);
wasm.complex_is_finite(bad); // => false
```

## See Also

[complex_is_nan](complex_is_nan.md) tests the `NaN` bit patterns alone.
