# sin_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/scalar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/scalar.ts)

**Surfaces:** package root

**Usage**

```ts
sin_f64(a: f64): f64
```

**See Also:** [`abs_f64`](../a-1/abs_f64.md) · [`acos_f64`](../a-1/acos_f64.md) · [`acosh_f64`](../a-1/acosh_f64.md) · [`add_f64`](../a-1/add_f64.md) · [`asin_f64`](../a-2/asin_f64.md) · [`asinh_f64`](../a-2/asinh_f64.md) · [`atan2_f64`](../a-2/atan2_f64.md) · [`atan_f64`](../a-2/atan_f64.md)
<!-- END GENERATED -->

Sine of an `f64`, in radians.

## Details

- `sin_f64(a)` is bit-equal to `Math.sin` on the values here, computed through the WebAssembly `sin` approximation.
- `sin(0)` gives exactly `0`, and `sin(π)` gives the residual `1.2246467991473532e-16`.

## Examples

### Basic Examples

```ts
sin_f64(0); // => 0
sin_f64(Math.PI); // => 1.2246467991473532e-16
```

## See Also

[cos_f64](../c-4/cos_f64.md) is the companion kernel, and [array_sin](../a-2/array_sin.md) applies it to a whole array.
