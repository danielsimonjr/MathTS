# neg_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/scalar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/scalar.ts)

**Surfaces:** package root

**Usage**

```ts
neg_f64(a: f64): f64
```

**See Also:** [`abs_f64`](../a-1/abs_f64.md) · [`acos_f64`](../a-1/acos_f64.md) · [`acosh_f64`](../a-1/acosh_f64.md) · [`add_f64`](../a-1/add_f64.md) · [`asin_f64`](../a-2/asin_f64.md) · [`asinh_f64`](../a-2/asinh_f64.md) · [`atan2_f64`](../a-2/atan2_f64.md) · [`atan_f64`](../a-2/atan_f64.md)
<!-- END GENERATED -->

Negates an `f64`.

## Details

- `neg_f64(a)` lowers to the WebAssembly `neg` instruction; the negation is exact and never overflows.
- `neg(-0)` gives `+0` and `neg(0)` gives `-0`, so the sign of zero is not lost.

## Examples

### Basic Examples

```ts
neg_f64(-2); // => 2
```

## See Also

[abs_f64](../a-1/abs_f64.md) strips the sign, and [array_neg](../a-2/array_neg.md) negates a whole array.
