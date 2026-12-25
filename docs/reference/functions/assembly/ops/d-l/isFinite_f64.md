# isFinite_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/scalar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/scalar.ts)

**Surfaces:** package root

**Usage**

```ts
isFinite_f64(a: f64): bool
```

**See Also:** [`abs_f64`](../a-1/abs_f64.md) · [`acos_f64`](../a-1/acos_f64.md) · [`acosh_f64`](../a-1/acosh_f64.md) · [`add_f64`](../a-1/add_f64.md) · [`asin_f64`](../a-2/asin_f64.md) · [`asinh_f64`](../a-2/asinh_f64.md) · [`atan2_f64`](../a-2/atan2_f64.md) · [`atan_f64`](../a-2/atan_f64.md)
<!-- END GENERATED -->

Whether an `f64` is finite.

## Details

- `isFinite_f64(a)` returns `true` when `a` is neither `NaN`, `Infinity` nor `-Infinity`.
- `Infinity`, `-Infinity` and `NaN` all give `false`.

## Examples

### Basic Examples

```ts
isFinite_f64(1); // => true
isFinite_f64(Infinity); // => false
```

## See Also

[isNaN_f64](isNaN_f64.md) tests for `NaN` alone.
