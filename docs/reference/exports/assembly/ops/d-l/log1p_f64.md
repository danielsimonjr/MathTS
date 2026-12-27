# log1p_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/scalar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/scalar.ts)

**Surfaces:** package root

**Usage**

```ts
log1p_f64(a: f64): f64
```

**See Also:** [`abs_f64`](../a-1/abs_f64.md) · [`acos_f64`](../a-1/acos_f64.md) · [`acosh_f64`](../a-1/acosh_f64.md) · [`add_f64`](../a-1/add_f64.md) · [`asin_f64`](../a-2/asin_f64.md) · [`asinh_f64`](../a-2/asinh_f64.md) · [`atan2_f64`](../a-2/atan2_f64.md) · [`atan_f64`](../a-2/atan_f64.md)
<!-- END GENERATED -->

`log(1 + x)` with full precision near zero.

## Details

- `log1p_f64(a)` calls `Math.log1p`, so it is bit-equal to the JS host function.
- For `a = 1e-10` the plain `log(1 + a)` rounds to `0`, while this kernel keeps the true value `9.999999999500001e-11`.

## Examples

### Basic Examples

```ts
log1p_f64(1e-10); // => 9.999999999500001e-11
```

## See Also

[log_f64](log_f64.md) for values away from `-1`, and [expm1_f64](expm1_f64.md) is the matching `e^x - 1`.
