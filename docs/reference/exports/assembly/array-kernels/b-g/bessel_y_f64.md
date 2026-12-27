# bessel_y_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/array-kernels/specfun/bessel.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/array-kernels/specfun/bessel.ts)

**Surfaces:** package root

**Usage**

```ts
bessel_y_f64(order: i32, xs: Float64Array): Float64Array
```

**See Also:** [`bessel_j0_f64`](bessel_j0_f64.md) · [`bessel_j1_f64`](bessel_j1_f64.md) · [`bessel_j_f64`](bessel_j_f64.md) · [`bessel_jn_f64`](bessel_jn_f64.md) · [`bessel_y0_f64`](bessel_y0_f64.md) · [`bessel_y1_f64`](bessel_y1_f64.md) · [`bessel_yn_f64`](bessel_yn_f64.md)
<!-- END GENERATED -->

Bessel function `Y_ν` of fixed integer order over an array.

## Details

- `bessel_y_f64(order, xs)` evaluates `Y_order(x)` at every entry of `xs` and returns a fresh `Float64Array`.
- The WebAssembly parameter `order` is a signed 32-bit integer. The same order applies to the entire input.
- Nonpositive entries give `NaN`.

## Examples

### Basic Examples

```ts
Array.from(bessel_y_f64(2, new Float64Array([1]))); // => [-1.6506826068162546]
```

## See Also

[bessel_y0_f64](bessel_y0_f64.md) and [bessel_y1_f64](bessel_y1_f64.md) are the fixed orders, and [bessel_j_f64](bessel_j_f64.md) is the first-kind pair.
