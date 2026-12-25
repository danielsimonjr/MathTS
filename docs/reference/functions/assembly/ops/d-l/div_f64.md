# div_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/scalar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/scalar.ts)

**Surfaces:** package root

**Usage**

```ts
div_f64(a: f64, b: f64): f64
```

**See Also:** [`abs_f64`](../a-1/abs_f64.md) · [`acos_f64`](../a-1/acos_f64.md) · [`acosh_f64`](../a-1/acosh_f64.md) · [`add_f64`](../a-1/add_f64.md) · [`asin_f64`](../a-2/asin_f64.md) · [`asinh_f64`](../a-2/asinh_f64.md) · [`atan2_f64`](../a-2/atan2_f64.md) · [`atan_f64`](../a-2/atan_f64.md)
<!-- END GENERATED -->

Divides two `f64` values.

## Details

- `div_f64(a, b)` lowers to one WebAssembly `f64.div` instruction, so `Infinity`, `-Infinity` and `NaN` follow the IEEE rules and the kernel never traps.
- A division by zero gives `±Infinity`, and `0/0` gives `NaN`.

## Examples

### Basic Examples

```ts
div_f64(1, 3); // => 0.3333333333333333
```

## See Also

[mul_f64](../m-2/mul_f64.md) multiplies, [mod_f64](../m-2/mod_f64.md) takes the remainder, and [array_div](../a-1/array_div.md) divides arrays element-wise.
