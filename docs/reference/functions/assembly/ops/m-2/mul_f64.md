# mul_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/scalar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/scalar.ts)

**Surfaces:** package root

**Usage**

```ts
mul_f64(a: f64, b: f64): f64
```

**See Also:** [`abs_f64`](../a-1/abs_f64.md) · [`acos_f64`](../a-1/acos_f64.md) · [`acosh_f64`](../a-1/acosh_f64.md) · [`add_f64`](../a-1/add_f64.md) · [`asin_f64`](../a-2/asin_f64.md) · [`asinh_f64`](../a-2/asinh_f64.md) · [`atan2_f64`](../a-2/atan2_f64.md) · [`atan_f64`](../a-2/atan_f64.md)
<!-- END GENERATED -->

Multiplies two `f64` values.

## Details

- `mul_f64(a, b)` lowers to one WebAssembly `f64.mul` instruction, so the result is the exact IEEE product.
- `Infinity` and `NaN` propagate as the IEEE rules prescribe; the kernel never traps.

## Examples

### Basic Examples

```ts
mul_f64(6, 7); // => 42
```

## See Also

[div_f64](../d-l/div_f64.md) divides, and [array_mul](../a-2/array_mul.md) multiplies arrays element-wise.
