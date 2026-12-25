# acosh_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/scalar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/scalar.ts)

**Surfaces:** package root

**Usage**

```ts
acosh_f64(a: f64): f64
```

**See Also:** [`abs_f64`](abs_f64.md) · [`acos_f64`](acos_f64.md) · [`add_f64`](add_f64.md) · [`asin_f64`](../a-2/asin_f64.md) · [`asinh_f64`](../a-2/asinh_f64.md) · [`atan2_f64`](../a-2/atan2_f64.md) · [`atan_f64`](../a-2/atan_f64.md) · [`atanh_f64`](../a-2/atanh_f64.md)
<!-- END GENERATED -->

Inverse hyperbolic cosine of an `f64`.

## Details

- `acosh_f64(a)` evaluates the closed form `log(a + sqrt(a*a - 1))` from the source, not the libm `acosh` kernel.
- The closed form loses up to one unit in the last place against `Math.acosh`, and an argument below `1` gives `NaN`.

## Examples

### Basic Examples

```ts
acosh_f64(2); // => 1.3169578969248166
acosh_f64(0.5); // => NaN
```

## See Also

[asinh_f64](../a-2/asinh_f64.md) and [atanh_f64](../a-2/atanh_f64.md) compute their inverses in the same closed log form.
