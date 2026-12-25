# cube_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/scalar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/scalar.ts)

**Surfaces:** package root

**Usage**

```ts
cube_f64(a: f64): f64
```

**See Also:** [`abs_f64`](../a-1/abs_f64.md) · [`acos_f64`](../a-1/acos_f64.md) · [`acosh_f64`](../a-1/acosh_f64.md) · [`add_f64`](../a-1/add_f64.md) · [`asin_f64`](../a-2/asin_f64.md) · [`asinh_f64`](../a-2/asinh_f64.md) · [`atan2_f64`](../a-2/atan2_f64.md) · [`atan_f64`](../a-2/atan_f64.md)
<!-- END GENERATED -->

Cubes an `f64`.

## Details

- `cube_f64(a)` evaluates `a * a * a` with two multiplications, so the rounding follows IEEE on each step.
- A `NaN` propagates, and large magnitudes overflow to `Infinity`.

## Examples

### Basic Examples

```ts
cube_f64(1.5); // => 3.375
```

## See Also

[square_f64](../n-v/square_f64.md) takes the second power, and [cbrt_f64](../c-1/cbrt_f64.md) is the inverse step.
