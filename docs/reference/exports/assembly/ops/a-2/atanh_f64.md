# atanh_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/scalar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/scalar.ts)

**Surfaces:** package root

**Usage**

```ts
atanh_f64(a: f64): f64
```

**See Also:** [`abs_f64`](../a-1/abs_f64.md) · [`acos_f64`](../a-1/acos_f64.md) · [`acosh_f64`](../a-1/acosh_f64.md) · [`add_f64`](../a-1/add_f64.md) · [`asin_f64`](asin_f64.md) · [`asinh_f64`](asinh_f64.md) · [`atan2_f64`](atan2_f64.md) · [`atan_f64`](atan_f64.md)
<!-- END GENERATED -->

Inverse hyperbolic tangent of an `f64`.

## Details

- `atanh_f64(a)` evaluates the closed form `0.5 * log((1 + a) / (1 - a))` from the source, not the libm `atanh` kernel.
- An argument at `±1` gives `±Infinity`, an argument outside `[-1, 1]` gives `NaN`, and the closed form loses up to one unit in the last place against `Math.atanh`.

## Examples

### Basic Examples

```ts
atanh_f64(0.5); // => 0.5493061443340548
```

## See Also

[acosh_f64](../a-1/acosh_f64.md) and [asinh_f64](asinh_f64.md) use the same closed log form.
