# ceil_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/scalar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/scalar.ts)

**Surfaces:** package root

**Usage**

```ts
ceil_f64(a: f64): f64
```

**See Also:** [`abs_f64`](../a-1/abs_f64.md) · [`acos_f64`](../a-1/acos_f64.md) · [`acosh_f64`](../a-1/acosh_f64.md) · [`add_f64`](../a-1/add_f64.md) · [`asin_f64`](../a-2/asin_f64.md) · [`asinh_f64`](../a-2/asinh_f64.md) · [`atan2_f64`](../a-2/atan2_f64.md) · [`atan_f64`](../a-2/atan_f64.md)
<!-- END GENERATED -->

Round toward positive infinity.

## Details

- `ceil_f64(a)` lowers to the WebAssembly `ceil` instruction, so it is bit-equal to `Math.ceil`.
- `ceil(-0.5)` gives `-0`, and an infinity gives itself.

## Examples

### Basic Examples

```ts
ceil_f64(-2.9); // => -2
ceil_f64(2.1); // => 3
```

## See Also

[floor_f64](../d-l/floor_f64.md) rounds the other way, and [trunc_f64](../n-v/trunc_f64.md) rounds toward zero.
