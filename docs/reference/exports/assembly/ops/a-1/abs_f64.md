# abs_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/scalar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/scalar.ts)

**Surfaces:** package root

**Usage**

```ts
abs_f64(a: f64): f64
```

**See Also:** [`acos_f64`](acos_f64.md) · [`acosh_f64`](acosh_f64.md) · [`add_f64`](add_f64.md) · [`asin_f64`](../a-2/asin_f64.md) · [`asinh_f64`](../a-2/asinh_f64.md) · [`atan2_f64`](../a-2/atan2_f64.md) · [`atan_f64`](../a-2/atan_f64.md) · [`atanh_f64`](../a-2/atanh_f64.md)
<!-- END GENERATED -->

Absolute value of an `f64`.

## Details

- `abs_f64(a)` lowers to the WebAssembly `abs` instruction, so it touches no library call and never traps.
- `abs(-0)` gives `+0`, and `NaN` gives `NaN`.

## Examples

### Basic Examples

```ts
abs_f64(-3.5); // => 3.5
abs_f64(2.5); // => 2.5
```

## See Also

[add_f64](add_f64.md) adds two values, and the array kernel [array_abs](array_abs.md) applies the same operation element-wise.
