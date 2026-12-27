# floor_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/scalar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/scalar.ts)

**Surfaces:** package root

**Usage**

```ts
floor_f64(a: f64): f64
```

**See Also:** [`abs_f64`](../a-1/abs_f64.md) · [`acos_f64`](../a-1/acos_f64.md) · [`acosh_f64`](../a-1/acosh_f64.md) · [`add_f64`](../a-1/add_f64.md) · [`asin_f64`](../a-2/asin_f64.md) · [`asinh_f64`](../a-2/asinh_f64.md) · [`atan2_f64`](../a-2/atan2_f64.md) · [`atan_f64`](../a-2/atan_f64.md)
<!-- END GENERATED -->

Round toward negative infinity.

## Details

- `floor_f64(a)` lowers to the WebAssembly `floor` instruction, so it is bit-equal to `Math.floor`.
- `floor(-0.3)` gives `-1`, and `floor(2)` gives `2`.

## Examples

### Basic Examples

```ts
floor_f64(-2.1); // => -3
floor_f64(2.9); // => 2
```

## See Also

[ceil_f64](../c-1/ceil_f64.md) rounds the other way, and [trunc_f64](../n-v/trunc_f64.md) rounds toward zero.
