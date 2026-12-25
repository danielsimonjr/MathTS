# atan_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/scalar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/scalar.ts)

**Surfaces:** package root

**Usage**

```ts
atan_f64(a: f64): f64
```

**See Also:** [`abs_f64`](../a-1/abs_f64.md) · [`acos_f64`](../a-1/acos_f64.md) · [`acosh_f64`](../a-1/acosh_f64.md) · [`add_f64`](../a-1/add_f64.md) · [`asin_f64`](asin_f64.md) · [`asinh_f64`](asinh_f64.md) · [`atan2_f64`](atan2_f64.md) · [`atanh_f64`](atanh_f64.md)
<!-- END GENERATED -->

Arc tangent of an `f64`, in radians.

## Details

- `atan_f64(a)` calls `Math.atan`, so it is bit-equal to the JS host function.
- Each quadrant has its own branch; use [atan2_f64](atan2_f64.md) when the signs of the coordinates matter.

## Examples

### Basic Examples

```ts
atan_f64(1); // => 0.7853981633974483
```

## See Also

[atan2_f64](atan2_f64.md) resolves the quadrant from two arguments.
