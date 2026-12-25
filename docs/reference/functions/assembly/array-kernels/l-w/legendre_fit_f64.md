# legendre_fit_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/array-kernels/poly.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/array-kernels/poly.ts)

**Surfaces:** package root

**Usage**

```ts
legendre_fit_f64(xs: Float64Array, ys: Float64Array, degree: i32): Float64Array
```

**See Also:** [`cheb_fit_f64`](../b-g/cheb_fit_f64.md) · [`poly_discriminant_f64`](poly_discriminant_f64.md) · [`poly_div_mod_f64`](poly_div_mod_f64.md) · [`poly_fit_f64`](poly_fit_f64.md) · [`poly_mul_f64`](poly_mul_f64.md) · [`poly_resultant_f64`](poly_resultant_f64.md)
<!-- END GENERATED -->

Least-squares fit in the Legendre basis.

## Details

- `legendre_fit_f64(xs, ys, degree)` builds the Legendre Vandermonde `P_0, P_1, ..., P_degree` by the three-term recurrence `(k+1) P_(k+1) = (2k+1) x P_k - k P_(k-1)` and solves it with the Householder QR of the file header; the result is the Legendre coefficients `[c0 .. c_d]`.
- The same rank rules as [poly_fit_f64](poly_fit_f64.md) return the one-element array `[NaN]`.

## Examples

### Basic Examples

```ts
Array.from(legendre_fit_f64(new Float64Array([-1, 0, 1]), new Float64Array([2, 1, 2]), 2)); // => [1.333333333333333, 1.0467283057891829e-16, 0.6666666666666664]
```

## See Also

[poly_fit_f64](poly_fit_f64.md) fits monomials, and [cheb_fit_f64](../b-g/cheb_fit_f64.md) fits the Chebyshev basis.
