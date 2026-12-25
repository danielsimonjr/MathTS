# poly_fit_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/array-kernels/poly.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/array-kernels/poly.ts)

**Surfaces:** package root

**Usage**

```ts
poly_fit_f64(xs: Float64Array, ys: Float64Array, degree: i32): Float64Array
```

**See Also:** [`cheb_fit_f64`](../b-g/cheb_fit_f64.md) · [`legendre_fit_f64`](legendre_fit_f64.md) · [`poly_discriminant_f64`](poly_discriminant_f64.md) · [`poly_div_mod_f64`](poly_div_mod_f64.md) · [`poly_mul_f64`](poly_mul_f64.md) · [`poly_resultant_f64`](poly_resultant_f64.md)
<!-- END GENERATED -->

Least-squares polynomial fit.

## Details

- `poly_fit_f64(xs, ys, degree)` solves the Vandermonde least-squares system of the `degree + 1` monomial columns through the Householder QR of the file header, and returns the coefficients `[a0 .. a_d]` (constant term first).
- A negative `degree`, fewer points than columns, an `xs`/`ys` length mismatch, or a rank-deficient column returns the one-element array `[NaN]`.

## Examples

### Basic Examples

```ts
Array.from(poly_fit_f64(new Float64Array([0, 1, 2]), new Float64Array([1, 3, 7]), 2)); // => [1, 1, 1]
```

## See Also

[cheb_fit_f64](../b-g/cheb_fit_f64.md) and [legendre_fit_f64](legendre_fit_f64.md) fit in the orthogonal bases, and [tridiag_solve_f64](tridiag_solve_f64.md) solves a different linear family.
