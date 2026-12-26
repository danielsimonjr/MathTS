# bessel_yn_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/array-kernels/specfun/bessel.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/array-kernels/specfun/bessel.ts)

**Surfaces:** package root

**Usage**

```ts
bessel_yn_f64(n: i32, xs: Float64Array): Float64Array
```

**See Also:** [`bessel_j0_f64`](bessel_j0_f64.md) · [`bessel_j1_f64`](bessel_j1_f64.md) · [`bessel_j_f64`](bessel_j_f64.md) · [`bessel_jn_f64`](bessel_jn_f64.md) · [`bessel_y0_f64`](bessel_y0_f64.md) · [`bessel_y1_f64`](bessel_y1_f64.md) · [`bessel_y_f64`](bessel_y_f64.md)
<!-- END GENERATED -->

Bessel function `Y_n` of an integer order over an array.

## Details

- `bessel_yn_f64(n, xs)` returns a fresh `Float64Array` with `Y_n(x)` for every element, with the integer order read once per call. The kernel selects a series, a Steed continued fraction or a Hankel expansion according to the argument.

## Examples

### Basic Examples

```ts
Array.from(bessel_yn_f64(3, new Float64Array([1]))); // => [-5.821517605964729]
```

## See Also

[bessel_jn_f64](bessel_jn_f64.md) is the first-kind pair, and [bessel_y_f64](bessel_y_f64.md) accepts the same integer order.
