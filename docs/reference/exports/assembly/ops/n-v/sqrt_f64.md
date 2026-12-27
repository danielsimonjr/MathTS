# sqrt_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/scalar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/scalar.ts)

**Surfaces:** package root

**Usage**

```ts
sqrt_f64(a: f64): f64
```

**See Also:** [`abs_f64`](../a-1/abs_f64.md) · [`acos_f64`](../a-1/acos_f64.md) · [`acosh_f64`](../a-1/acosh_f64.md) · [`add_f64`](../a-1/add_f64.md) · [`asin_f64`](../a-2/asin_f64.md) · [`asinh_f64`](../a-2/asinh_f64.md) · [`atan2_f64`](../a-2/atan2_f64.md) · [`atan_f64`](../a-2/atan_f64.md)
<!-- END GENERATED -->

Square root of an `f64`.

## Details

- `sqrt_f64(a)` lowers to the WebAssembly `sqrt` instruction, so it is bit-equal to `Math.sqrt` and never approximated.
- A negative argument gives `NaN`, and `sqrt(-0)` gives `-0`.

## Examples

### Basic Examples

```ts
sqrt_f64(2); // => 1.4142135623730951
```

## See Also

[square_f64](square_f64.md) is the inverse step, and [array_sqrt](../a-2/array_sqrt.md) applies it to a whole array.
