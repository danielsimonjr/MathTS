# bessel_j0_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/array-kernels/specfun/bessel.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/array-kernels/specfun/bessel.ts)

**Surfaces:** package root

**Usage**

```ts
bessel_j0_f64(xs: Float64Array): Float64Array
```

**See Also:** [`bessel_j1_f64`](bessel_j1_f64.md) · [`bessel_j_f64`](bessel_j_f64.md) · [`bessel_jn_f64`](bessel_jn_f64.md) · [`bessel_y0_f64`](bessel_y0_f64.md) · [`bessel_y1_f64`](bessel_y1_f64.md) · [`bessel_y_f64`](bessel_y_f64.md) · [`bessel_yn_f64`](bessel_yn_f64.md)
<!-- END GENERATED -->

Bessel function `J_0` over an array.

## Details

- `bessel_j0_f64(xs)` returns a fresh `Float64Array` with `J_0(x)` for every element: the ascending series to `4`, the Steed continued fraction to `17`, and the Hankel asymptotic expansion above, stopping the asymptotic series near its smallest term.
- `J_0` is even, so the sign of the input does not enter.

## Examples

### Basic Examples

```ts
Array.from(bessel_j0_f64(new Float64Array([1, 2]))); // => [0.7651976865579666, 0.22389077914123562]
```

## See Also

[bessel_j1_f64](bessel_j1_f64.md) is the next order, and [bessel_y0_f64](bessel_y0_f64.md) the second-kind pair.
