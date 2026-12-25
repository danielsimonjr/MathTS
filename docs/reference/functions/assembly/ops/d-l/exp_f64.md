# exp_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/scalar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/scalar.ts)

**Surfaces:** package root

**Usage**

```ts
exp_f64(a: f64): f64
```

**See Also:** [`abs_f64`](../a-1/abs_f64.md) · [`acos_f64`](../a-1/acos_f64.md) · [`acosh_f64`](../a-1/acosh_f64.md) · [`add_f64`](../a-1/add_f64.md) · [`asin_f64`](../a-2/asin_f64.md) · [`asinh_f64`](../a-2/asinh_f64.md) · [`atan2_f64`](../a-2/atan2_f64.md) · [`atan_f64`](../a-2/atan_f64.md)
<!-- END GENERATED -->

Natural exponential of an `f64`.

## Details

- `exp_f64(a)` lowers to the WebAssembly `exp` approximation, so the values differ from `Math.exp` by about one unit in the last place.
- A large positive `a` overflows to `Infinity`, and a large negative `a` underflows to `0`.

## Examples

### Basic Examples

```ts
exp_f64(1); // => 2.7182818284590455
```

## See Also

[log_f64](log_f64.md) inverts it, and [expm1_f64](expm1_f64.md) keeps the precision near zero.
