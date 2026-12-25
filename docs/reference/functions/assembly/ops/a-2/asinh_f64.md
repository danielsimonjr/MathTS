# asinh_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/scalar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/scalar.ts)

**Surfaces:** package root

**Usage**

```ts
asinh_f64(a: f64): f64
```

**See Also:** [`abs_f64`](../a-1/abs_f64.md) · [`acos_f64`](../a-1/acos_f64.md) · [`acosh_f64`](../a-1/acosh_f64.md) · [`add_f64`](../a-1/add_f64.md) · [`asin_f64`](asin_f64.md) · [`atan2_f64`](atan2_f64.md) · [`atan_f64`](atan_f64.md) · [`atanh_f64`](atanh_f64.md)
<!-- END GENERATED -->

Inverse hyperbolic sine of an `f64`.

## Details

- `asinh_f64(a)` evaluates the closed form `log(a + sqrt(a*a + 1))` from the source, not the libm `asinh` kernel.
- The closed form loses up to one unit in the last place against `Math.asinh`.

## Examples

### Basic Examples

```ts
asinh_f64(1); // => 0.8813735870195429
```

## See Also

[acosh_f64](../a-1/acosh_f64.md) and [atanh_f64](atanh_f64.md) compute their inverses in the same closed log form.
