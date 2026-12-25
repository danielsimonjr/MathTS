# acos_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/scalar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/scalar.ts)

**Surfaces:** package root

**Usage**

```ts
acos_f64(a: f64): f64
```

**See Also:** [`abs_f64`](abs_f64.md) · [`acosh_f64`](acosh_f64.md) · [`add_f64`](add_f64.md) · [`asin_f64`](../a-2/asin_f64.md) · [`asinh_f64`](../a-2/asinh_f64.md) · [`atan2_f64`](../a-2/atan2_f64.md) · [`atan_f64`](../a-2/atan_f64.md) · [`atanh_f64`](../a-2/atanh_f64.md)
<!-- END GENERATED -->

Arc cosine of an `f64`, in radians.

## Details

- `acos_f64(a)` calls `Math.acos`, so it is bit-equal to the JS host function.
- An argument outside `[-1, 1]` gives `NaN`.

## Examples

### Basic Examples

```ts
acos_f64(0.5); // => 1.0471975511965979
acos_f64(2); // => NaN
```

## See Also

[asin_f64](../a-2/asin_f64.md) gives the arc sine, and [atan_f64](../a-2/atan_f64.md) the arc tangent.
