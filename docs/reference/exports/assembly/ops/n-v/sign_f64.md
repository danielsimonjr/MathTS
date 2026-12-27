# sign_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/scalar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/scalar.ts)

**Surfaces:** package root

**Usage**

```ts
sign_f64(a: f64): f64
```

**See Also:** [`abs_f64`](../a-1/abs_f64.md) · [`acos_f64`](../a-1/acos_f64.md) · [`acosh_f64`](../a-1/acosh_f64.md) · [`add_f64`](../a-1/add_f64.md) · [`asin_f64`](../a-2/asin_f64.md) · [`asinh_f64`](../a-2/asinh_f64.md) · [`atan2_f64`](../a-2/atan2_f64.md) · [`atan_f64`](../a-2/atan_f64.md)
<!-- END GENERATED -->

Sign of an `f64`.

## Details

- `sign_f64(a)` gives `1` for a positive `a` and `-1` for a negative `a`.
- A `NaN` argument gives `0`, which differs from `Math.sign`, and a zero of either sign gives `0`.

## Examples

### Basic Examples

```ts
sign_f64(-2.5); // => -1
sign_f64(NaN); // => 0
```

## See Also

[abs_f64](../a-1/abs_f64.md) drops the sign, and [isNaN_f64](../d-l/isNaN_f64.md) tests for `NaN` alone.
