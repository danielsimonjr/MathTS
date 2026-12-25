# asin_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/scalar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/scalar.ts)

**Surfaces:** package root

**Usage**

```ts
asin_f64(a: f64): f64
```

**See Also:** [`abs_f64`](../a-1/abs_f64.md) · [`acos_f64`](../a-1/acos_f64.md) · [`acosh_f64`](../a-1/acosh_f64.md) · [`add_f64`](../a-1/add_f64.md) · [`asinh_f64`](asinh_f64.md) · [`atan2_f64`](atan2_f64.md) · [`atan_f64`](atan_f64.md) · [`atanh_f64`](atanh_f64.md)
<!-- END GENERATED -->

Arc sine of an `f64`, in radians.

## Details

- `asin_f64(a)` calls `Math.asin`, so it is bit-equal to the JS host function.
- An argument outside `[-1, 1]` gives `NaN`.

## Examples

### Basic Examples

```ts
asin_f64(0.5); // => 0.5235987755982989
asin_f64(1.5); // => NaN
```

## See Also

[acos_f64](../a-1/acos_f64.md) gives the arc cosine, and [atan_f64](atan_f64.md) the arc tangent.
