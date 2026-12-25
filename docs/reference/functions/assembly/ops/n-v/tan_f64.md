# tan_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/scalar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/scalar.ts)

**Surfaces:** package root

**Usage**

```ts
tan_f64(a: f64): f64
```

**See Also:** [`abs_f64`](../a-1/abs_f64.md) · [`acos_f64`](../a-1/acos_f64.md) · [`acosh_f64`](../a-1/acosh_f64.md) · [`add_f64`](../a-1/add_f64.md) · [`asin_f64`](../a-2/asin_f64.md) · [`asinh_f64`](../a-2/asinh_f64.md) · [`atan2_f64`](../a-2/atan2_f64.md) · [`atan_f64`](../a-2/atan_f64.md)
<!-- END GENERATED -->

Tangent of an `f64`, in radians.

## Details

- `tan_f64(a)` is bit-equal to `Math.tan` on the values here, computed through the WebAssembly `tan` approximation.
- A zero argument gives a zero, and `tan(π/2)` overflows to a large finite value, not `Infinity`.

## Examples

### Basic Examples

```ts
tan_f64(0); // => 0
```

## See Also

[sin_f64](sin_f64.md) and [cos_f64](../c-4/cos_f64.md) compose it, and [atan_f64](../a-2/atan_f64.md) inverts it.
