# sub_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/scalar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/scalar.ts)

**Surfaces:** package root

**Usage**

```ts
sub_f64(a: f64, b: f64): f64
```

**See Also:** [`abs_f64`](../a-1/abs_f64.md) · [`acos_f64`](../a-1/acos_f64.md) · [`acosh_f64`](../a-1/acosh_f64.md) · [`add_f64`](../a-1/add_f64.md) · [`asin_f64`](../a-2/asin_f64.md) · [`asinh_f64`](../a-2/asinh_f64.md) · [`atan2_f64`](../a-2/atan2_f64.md) · [`atan_f64`](../a-2/atan_f64.md)
<!-- END GENERATED -->

Subtracts two `f64` values.

## Details

- `sub_f64(a, b)` lowers to one WebAssembly `f64.sub` instruction, so the result is the exact IEEE difference.
- An overflow gives `±Infinity`, and a `NaN` propagates; the kernel never traps.

## Examples

### Basic Examples

```ts
sub_f64(10, 3); // => 7
```

## See Also

[add_f64](../a-1/add_f64.md) is the inverse step, and [array_sub](../a-2/array_sub.md) subtracts arrays element-wise.
