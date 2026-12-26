# bessel_y0_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/array-kernels/specfun/bessel.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/array-kernels/specfun/bessel.ts)

**Surfaces:** package root

**Usage**

```ts
bessel_y0_f64(xs: Float64Array): Float64Array
```

**See Also:** [`bessel_j0_f64`](bessel_j0_f64.md) · [`bessel_j1_f64`](bessel_j1_f64.md) · [`bessel_j_f64`](bessel_j_f64.md) · [`bessel_jn_f64`](bessel_jn_f64.md) · [`bessel_y1_f64`](bessel_y1_f64.md) · [`bessel_y_f64`](bessel_y_f64.md) · [`bessel_yn_f64`](bessel_yn_f64.md)
<!-- END GENERATED -->

Bessel function `Y_0` over an array.

## Details

- `bessel_y0_f64(xs)` returns a fresh `Float64Array` with `Y_0(x)` for every element. `Y_0` diverges like `log(x)` at the origin.
- The real-valued kernel accepts positive arguments. Nonpositive entries give `NaN`.

## Examples

### Basic Examples

```ts
Array.from(bessel_y0_f64(new Float64Array([1, 2]))); // => [0.088256964215677, 0.5103756726497453]
```

## See Also

[bessel_y1_f64](bessel_y1_f64.md) is the next order, and [bessel_j0_f64](bessel_j0_f64.md) the first-kind pair.
