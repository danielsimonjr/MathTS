# mod_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/scalar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/scalar.ts)

**Surfaces:** package root

**Usage**

```ts
mod_f64(a: f64, b: f64): f64
```

**See Also:** [`abs_f64`](../a-1/abs_f64.md) · [`acos_f64`](../a-1/acos_f64.md) · [`acosh_f64`](../a-1/acosh_f64.md) · [`add_f64`](../a-1/add_f64.md) · [`asin_f64`](../a-2/asin_f64.md) · [`asinh_f64`](../a-2/asinh_f64.md) · [`atan2_f64`](../a-2/atan2_f64.md) · [`atan_f64`](../a-2/atan_f64.md)
<!-- END GENERATED -->

Remainder of a division.

## Details

- `mod_f64(a, b)` evaluates `a % b`, the IEEE remainder whose sign follows the dividend: `mod(-7, 3)` gives `-1`.
- A zero divisor gives `NaN`, and the kernel never traps.

## Examples

### Basic Examples

```ts
mod_f64(-7, 3); // => -1
mod_f64(7, 3); // => 1
```

## See Also

[div_f64](../d-l/div_f64.md) gives the quotient, and [bitXor_i32_array](../b/bitXor_i32_array.md) works on integer arrays instead.
