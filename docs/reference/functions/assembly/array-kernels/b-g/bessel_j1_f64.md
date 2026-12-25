# bessel_j1_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/array-kernels/specfun/bessel.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/array-kernels/specfun/bessel.ts)

**Surfaces:** package root

**Usage**

```ts
bessel_j1_f64(xs: Float64Array): Float64Array
```

**See Also:** [`bessel_j0_f64`](bessel_j0_f64.md) · [`bessel_j_f64`](bessel_j_f64.md) · [`bessel_jn_f64`](bessel_jn_f64.md) · [`bessel_y0_f64`](bessel_y0_f64.md) · [`bessel_y1_f64`](bessel_y1_f64.md) · [`bessel_y_f64`](bessel_y_f64.md) · [`bessel_yn_f64`](bessel_yn_f64.md)
<!-- END GENERATED -->

Bessel function `J_1` over an array.

## Details

- `bessel_j1_f64(xs)` returns a fresh `Float64Array` with `J_1(x)` for every element, through the same three regimes of the file header: the ascending series, the Steed continued fraction, and the Hankel expansion above `17`.
- `J_1` is odd, and its first positive zero sits at about `3.8317`.

## Examples

### Basic Examples

```ts
Array.from(bessel_j1_f64(new Float64Array([1, 2]))); // => [0.44005058574493355, 0.5767248077568736]
```

## See Also

[bessel_j0_f64](bessel_j0_f64.md) is the lower order, and [bessel_y1_f64](bessel_y1_f64.md) the second-kind pair.
