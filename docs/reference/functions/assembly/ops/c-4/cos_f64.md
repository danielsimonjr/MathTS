# cos_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/scalar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/scalar.ts)

**Surfaces:** package root

**Usage**

```ts
cos_f64(a: f64): f64
```

**See Also:** [`abs_f64`](../a-1/abs_f64.md) · [`acos_f64`](../a-1/acos_f64.md) · [`acosh_f64`](../a-1/acosh_f64.md) · [`add_f64`](../a-1/add_f64.md) · [`asin_f64`](../a-2/asin_f64.md) · [`asinh_f64`](../a-2/asinh_f64.md) · [`atan2_f64`](../a-2/atan2_f64.md) · [`atan_f64`](../a-2/atan_f64.md)
<!-- END GENERATED -->

Cosine of an `f64`, in radians.

## Details

- `cos_f64(a)` lowers to the WebAssembly `cos` approximation, so the values differ from `Math.cos` by at most about one unit in the last place.
- `cos(±π/2)` gives the residual about `-1.8e-16`, and `cos(0)` gives exactly `1`.

## Examples

### Basic Examples

```ts
cos_f64(0); // => 1
cos_f64(Math.PI); // => -1
```

## See Also

[sin_f64](../n-v/sin_f64.md) is the companion kernel, and [array_cos](../a-1/array_cos.md) applies it to a whole array.
