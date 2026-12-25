# trunc_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/scalar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/scalar.ts)

**Surfaces:** package root

**Usage**

```ts
trunc_f64(a: f64): f64
```

**See Also:** [`abs_f64`](../a-1/abs_f64.md) · [`acos_f64`](../a-1/acos_f64.md) · [`acosh_f64`](../a-1/acosh_f64.md) · [`add_f64`](../a-1/add_f64.md) · [`asin_f64`](../a-2/asin_f64.md) · [`asinh_f64`](../a-2/asinh_f64.md) · [`atan2_f64`](../a-2/atan2_f64.md) · [`atan_f64`](../a-2/atan_f64.md)
<!-- END GENERATED -->

Round toward zero.

## Details

- `trunc_f64(a)` lowers to the WebAssembly `trunc` instruction, so it is bit-equal to `Math.trunc`.
- `trunc(-2.7)` gives `-2`, which differs from `floor`, and `trunc(±Infinity)` gives itself.

## Examples

### Basic Examples

```ts
trunc_f64(-2.7); // => -2
trunc_f64(2.7); // => 2
```

## See Also

[floor_f64](../d-l/floor_f64.md) and [ceil_f64](../c-1/ceil_f64.md) round in one direction, and [round_f64](round_f64.md) uses the nearest integer.
