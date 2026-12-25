# pow_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/scalar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/scalar.ts)

**Surfaces:** package root

**Usage**

```ts
pow_f64(a: f64, b: f64): f64
```

**See Also:** [`abs_f64`](../a-1/abs_f64.md) · [`acos_f64`](../a-1/acos_f64.md) · [`acosh_f64`](../a-1/acosh_f64.md) · [`add_f64`](../a-1/add_f64.md) · [`asin_f64`](../a-2/asin_f64.md) · [`asinh_f64`](../a-2/asinh_f64.md) · [`atan2_f64`](../a-2/atan2_f64.md) · [`atan_f64`](../a-2/atan_f64.md)
<!-- END GENERATED -->

Raises an `f64` to a power.

## Details

- `pow_f64(a, b)` calls `Math.pow`, so it is bit-equal to the JS host function.
- `pow(0, -1)` gives `Infinity`, and a negative base with a fractional exponent gives `NaN`.

## Examples

### Basic Examples

```ts
pow_f64(2, 10); // => 1024
```

## See Also

[sqrt_f64](sqrt_f64.md) and [cbrt_f64](../c-1/cbrt_f64.md) fix the exponent, and [complex_pow](../c-3/complex_pow.md) raises a complex value to a real power.
