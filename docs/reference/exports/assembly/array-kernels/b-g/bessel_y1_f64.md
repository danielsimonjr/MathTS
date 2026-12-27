# bessel_y1_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/array-kernels/specfun/bessel.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/array-kernels/specfun/bessel.ts)

**Surfaces:** package root

**Usage**

```ts
bessel_y1_f64(xs: Float64Array): Float64Array
```

**See Also:** [`bessel_j0_f64`](bessel_j0_f64.md) · [`bessel_j1_f64`](bessel_j1_f64.md) · [`bessel_j_f64`](bessel_j_f64.md) · [`bessel_jn_f64`](bessel_jn_f64.md) · [`bessel_y0_f64`](bessel_y0_f64.md) · [`bessel_y_f64`](bessel_y_f64.md) · [`bessel_yn_f64`](bessel_yn_f64.md)
<!-- END GENERATED -->

Bessel function `Y_1` over an array.

## Details

- `bessel_y1_f64(xs)` returns a fresh `Float64Array` with `Y_1(x)` for every element. `Y_1` diverges like `-2/(πx)` at the origin.
- The real-valued kernel accepts positive arguments. Nonpositive entries give `NaN`.

## Examples

### Basic Examples

```ts
Array.from(bessel_y1_f64(new Float64Array([1, 2]))); // => [-0.7812128213002888, -0.10703243154093743]
```

### Scope

The function changes sign between 2 and 3. Values at and below zero fall outside the real domain.

```ts
const y = bessel_y1_f64(Float64Array.of(-1, 0, 2, 3));
Array.from(y, Math.sign); // => [NaN, NaN, -1, 1]
```

## See Also

[bessel_y0_f64](bessel_y0_f64.md) is the lower order, and [bessel_j1_f64](bessel_j1_f64.md) the first-kind pair.
