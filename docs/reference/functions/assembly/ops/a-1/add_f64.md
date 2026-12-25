# add_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/scalar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/scalar.ts)

**Surfaces:** package root

**Usage**

```ts
add_f64(a: f64, b: f64): f64
```

**See Also:** [`abs_f64`](abs_f64.md) · [`acos_f64`](acos_f64.md) · [`acosh_f64`](acosh_f64.md) · [`asin_f64`](../a-2/asin_f64.md) · [`asinh_f64`](../a-2/asinh_f64.md) · [`atan2_f64`](../a-2/atan2_f64.md) · [`atan_f64`](../a-2/atan_f64.md) · [`atanh_f64`](../a-2/atanh_f64.md)
<!-- END GENERATED -->

Adds two `f64` values.

## Details

- `add_f64(a, b)` lowers to one WebAssembly `f64.add` instruction, so the result is the exact IEEE sum, `0.1 + 0.2` included.
- `Infinity` and `NaN` propagate as the IEEE rules prescribe; the kernel never traps.

## Examples

### Basic Examples

```ts
add_f64(0.1, 0.2); // => 0.30000000000000004
add_f64(-1, 1); // => 0
```

## See Also

[sub_f64](../n-v/sub_f64.md) subtracts, and [array_add](array_add.md) adds two arrays element-wise.
