# clamp_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/scalar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/scalar.ts)

**Surfaces:** package root

**Usage**

```ts
clamp_f64(value: f64, lo: f64, hi: f64): f64
```

**See Also:** [`abs_f64`](../a-1/abs_f64.md) · [`acos_f64`](../a-1/acos_f64.md) · [`acosh_f64`](../a-1/acosh_f64.md) · [`add_f64`](../a-1/add_f64.md) · [`asin_f64`](../a-2/asin_f64.md) · [`asinh_f64`](../a-2/asinh_f64.md) · [`atan2_f64`](../a-2/atan2_f64.md) · [`atan_f64`](../a-2/atan_f64.md)
<!-- END GENERATED -->

Clamps a value into `[lo, hi]`.

## Details

- `clamp_f64(value, lo, hi)` evaluates `max(lo, min(hi, value))`, so a `NaN` argument gives `NaN`.
- No range check: a `lo` above `hi` returns `lo`.

## Examples

### Basic Examples

```ts
clamp_f64(5, 0, 3); // => 3
clamp_f64(-2, 0, 3); // => 0
```

## See Also

[array_clamp_inplace](../a-1/array_clamp_inplace.md) clamps a whole array, and [min_f64](../m-2/min_f64.md) and [max_f64](../m-2/max_f64.md) compose the same expression.
