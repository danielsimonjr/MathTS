# nthRoot_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/scalar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/scalar.ts)

**Surfaces:** package root

**Usage**

```ts
nthRoot_f64(a: f64, n: f64): f64
```

**See Also:** [`abs_f64`](../a-1/abs_f64.md) · [`acos_f64`](../a-1/acos_f64.md) · [`acosh_f64`](../a-1/acosh_f64.md) · [`add_f64`](../a-1/add_f64.md) · [`asin_f64`](../a-2/asin_f64.md) · [`asinh_f64`](../a-2/asinh_f64.md) · [`atan2_f64`](../a-2/atan2_f64.md) · [`atan_f64`](../a-2/atan_f64.md)
<!-- END GENERATED -->

Real n-th root of an `f64`.

## Details

- `nthRoot_f64(a, n)` computes `pow(a, 1/n)` for `a >= 0`, and with a negative `a` only an odd integer `n` gives the real root `-pow(-a, 1/n)`.
- `n = 0` gives `NaN`, and a negative base with an even or fractional `n` gives `NaN`.
- The odd-integer test compares `i64(n)` against `n`, so a large fractional `n` still gives `NaN`.

## Examples

### Basic Examples

```ts
nthRoot_f64(27, 3); // => 3
nthRoot_f64(-27, 3); // => -3
nthRoot_f64(-16, 2); // => NaN
nthRoot_f64(5, 0); // => NaN
```

## See Also

[cbrt_f64](../c-1/cbrt_f64.md) fixes the degree at 3, and [pow_f64](pow_f64.md) is the direct power.
