# isNaN_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/scalar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/scalar.ts)

**Surfaces:** package root

**Usage**

```ts
isNaN_f64(a: f64): bool
```

**See Also:** [`abs_f64`](../a-1/abs_f64.md) · [`acos_f64`](../a-1/acos_f64.md) · [`acosh_f64`](../a-1/acosh_f64.md) · [`add_f64`](../a-1/add_f64.md) · [`asin_f64`](../a-2/asin_f64.md) · [`asinh_f64`](../a-2/asinh_f64.md) · [`atan2_f64`](../a-2/atan2_f64.md) · [`atan_f64`](../a-2/atan_f64.md)
<!-- END GENERATED -->

Whether an `f64` is `NaN`.

## Details

- `isNaN_f64(a)` returns `true` only for the `NaN` bit pattern; the test never traps.
- A `NaN` argument of any other kernel propagates through it; use this test to branch on a missing value.

## Examples

### Basic Examples

```ts
isNaN_f64(NaN); // => true
isNaN_f64(1); // => false
```

## See Also

[isFinite_f64](isFinite_f64.md) rejects the infinities as well, and [complex_is_nan](../c-3/complex_is_nan.md) tests a complex value.
