# expm1_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/scalar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/scalar.ts)

**Surfaces:** package root

**Usage**

```ts
expm1_f64(a: f64): f64
```

**See Also:** [`abs_f64`](../a-1/abs_f64.md) · [`acos_f64`](../a-1/acos_f64.md) · [`acosh_f64`](../a-1/acosh_f64.md) · [`add_f64`](../a-1/add_f64.md) · [`asin_f64`](../a-2/asin_f64.md) · [`asinh_f64`](../a-2/asinh_f64.md) · [`atan2_f64`](../a-2/atan2_f64.md) · [`atan_f64`](../a-2/atan_f64.md)
<!-- END GENERATED -->

`e^x - 1` with full precision near zero.

## Details

- `expm1_f64(a)` calls `Math.expm1`, so it is bit-equal to the JS host function.
- For `a = 1e-10` the plain `exp(a) - 1` loses every digit, while this kernel returns the true sum `1.00000000005e-10`.

## Examples

### Basic Examples

```ts
expm1_f64(1e-10); // => 1.00000000005e-10
```

## See Also

[exp_f64](exp_f64.md) for values away from zero, and [log1p_f64](log1p_f64.md) is the matching `log(1 + x)`.
