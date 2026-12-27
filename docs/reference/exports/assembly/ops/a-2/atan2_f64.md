# atan2_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/scalar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/scalar.ts)

**Surfaces:** package root

**Usage**

```ts
atan2_f64(y: f64, x: f64): f64
```

**See Also:** [`abs_f64`](../a-1/abs_f64.md) · [`acos_f64`](../a-1/acos_f64.md) · [`acosh_f64`](../a-1/acosh_f64.md) · [`add_f64`](../a-1/add_f64.md) · [`asin_f64`](asin_f64.md) · [`asinh_f64`](asinh_f64.md) · [`atan_f64`](atan_f64.md) · [`atanh_f64`](atanh_f64.md)
<!-- END GENERATED -->

Two-argument arc tangent, in radians.

## Details

- `atan2_f64(y, x)` calls `Math.atan2`, so it is bit-equal to the JS host function and resolves the quadrant from the signs of both arguments.
- The result lies in `(-pi, pi]`, and `atan2(0, 0)` gives `0`.

## Examples

### Basic Examples

```ts
atan2_f64(1, -1); // => 2.356194490192345
```

## See Also

[atan_f64](atan_f64.md) takes one argument, and [complex_arg](../c-1/complex_arg.md) gives the phase of a complex value.
