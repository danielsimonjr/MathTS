# square_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/scalar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/scalar.ts)

**Surfaces:** package root

**Usage**

```ts
square_f64(a: f64): f64
```

**See Also:** [`abs_f64`](../a-1/abs_f64.md) · [`acos_f64`](../a-1/acos_f64.md) · [`acosh_f64`](../a-1/acosh_f64.md) · [`add_f64`](../a-1/add_f64.md) · [`asin_f64`](../a-2/asin_f64.md) · [`asinh_f64`](../a-2/asinh_f64.md) · [`atan2_f64`](../a-2/atan2_f64.md) · [`atan_f64`](../a-2/atan_f64.md)
<!-- END GENERATED -->

Squares an `f64`.

## Details

- `square_f64(a)` evaluates `a * a` with one multiplication, so it is exact IEEE rounding of the true square.
- A `NaN` propagates, and large magnitudes overflow to `Infinity`.

## Examples

### Basic Examples

```ts
square_f64(1.5); // => 2.25
```

## See Also

[sqrt_f64](sqrt_f64.md) is the inverse step, and [cube_f64](../c-4/cube_f64.md) takes the third power.
