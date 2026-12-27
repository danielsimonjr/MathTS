# tanh_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/scalar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/scalar.ts)

**Surfaces:** package root

**Usage**

```ts
tanh_f64(a: f64): f64
```

**See Also:** [`abs_f64`](../a-1/abs_f64.md) · [`acos_f64`](../a-1/acos_f64.md) · [`acosh_f64`](../a-1/acosh_f64.md) · [`add_f64`](../a-1/add_f64.md) · [`asin_f64`](../a-2/asin_f64.md) · [`asinh_f64`](../a-2/asinh_f64.md) · [`atan2_f64`](../a-2/atan2_f64.md) · [`atan_f64`](../a-2/atan_f64.md)
<!-- END GENERATED -->

Hyperbolic tangent of an `f64`.

## Details

- `tanh_f64(a)` evaluates `(exp(2a) - 1) / (exp(2a) + 1)` from the source; a large `a` converges the fraction to `1`.
- `tanh` is odd, and `tanh(0)` gives `0`.

## Examples

### Basic Examples

```ts
tanh_f64(0.5); // => 0.4621171572600098
```

## See Also

[sinh_f64](sinh_f64.md) and [cosh_f64](../c-4/cosh_f64.md) build it, and [atanh_f64](../a-2/atanh_f64.md) inverts it.
